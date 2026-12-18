"use client";
// Rangkul's own 3D objects (public/models, glbkit): one small WebGL view each, lit up-left like the
// neumorphic UI. Mounts as it nears the screen and frees its context when far away, sleeps off screen,
// holds still under reduced motion. `mood` names a looping clip and crossfades whenever it changes.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { isLite } from "@/lib/lite";

export interface ModelProps {
  src: string;
  label: string;
  fallback: React.ReactNode;
  loop?: string[]; // clips that run all the time
  mood?: string; // one looping clip in place of `loop`, crossfaded on change
  intro?: string; // played once on load, then the loop
  tap?: string; // played once on click
  every?: [string, number]; // a clip replayed every n seconds
  tilt?: number; // camera height: 0 is eye level
  lift?: number; // moves the object up in its frame, as a share of its size
  zoom?: number; // above 1 frames it tighter
  hold?: boolean; // keeps `intro` waiting until this turns false
  /** Full-stage framing in place of fitting the bounds: model y 0 sits at 80% of the height and y `top`
   *  at 38%; `onAnchor` gets that top point in px inside the host (the opener puts its logo there). */
  stage?: { top: number; onAnchor?: (x: number, y: number) => void };
  /** The slime's face, over whatever its clip does: eyes shut, or one eye peeking. */
  eyes?: "open" | "closed" | "peek";
  look?: boolean; // the irises follow the pointer
  turn?: boolean; // the whole object leans toward the pointer
  className?: string;
}

const FADE = 0.35;

// The landing splash builds every view while it holds (landing/preload), one at a time so each build has the
// main thread to itself, and none is left to build mid-scroll. A view that takes over 1.5 s is not waited for.
// Views still loading their code join the line when they mount; it is done once nothing new joins for 300 ms.
const builders = new Set<() => Promise<void>>();
let line: Promise<void> | null = null;
const join = (build: () => Promise<void>) => { line = line!.then(build); };
export async function buildAllViews() {
  if (!line) { line = Promise.resolve(); builders.forEach(join); }
  for (let seen = null; seen !== line; ) {
    seen = line;
    await seen;
    await new Promise((r) => setTimeout(r, 300));
  }
}

export function ModelView({ src, label, fallback, loop = [], mood, intro, tap, every, tilt = 0.2, lift = 0, zoom = 1, hold = false, stage, eyes = "open", look = false, turn = false, className = "size-full" }: ModelProps) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ tap: () => void; mood: (m: string) => void; release: () => void; face: () => void } | null>(null);
  const eyesRef = useRef(eyes);
  const lookRef = useRef(look);
  const moodRef = useRef(mood);
  const holdRef = useRef(hold);
  const anchorRef = useRef(stage?.onAnchor);
  const stageTop = stage?.top;
  useEffect(() => { anchorRef.current = stage?.onAnchor; });
  const [failed, setFailed] = useState(false);
  const loopKey = loop.join();
  const everyKey = every?.join();

  useEffect(() => {
    moodRef.current = mood;
    if (mood) api.current?.mood(mood);
  }, [mood]);

  useEffect(() => {
    eyesRef.current = eyes;
    lookRef.current = look;
    api.current?.face();
  }, [eyes, look]);

  useEffect(() => {
    holdRef.current = hold;
    if (!hold) api.current?.release();
  }, [hold]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const slow = isLite();
    let onScreen = false, raf = 0, last = 0;
    let render: ((now: number) => void) | null = null;
    let unmount: (() => void) | null = null;
    let face: ((dt?: number) => void) | null = null;
    let sway: ((dt: number) => void) | null = null;
    const offs: (() => void)[] = [];
    const visible = () => onScreen && !document.hidden;
    const kick = () => { if (!raf && !reduced && visible() && render) raf = requestAnimationFrame(render); };

    function mount() {
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        setFailed(true);
        return;
      }
      let alive = true;
      // A slow device (lib/lite) draws at 1x and 30fps; any device drops to 1x if frames run long.
      // A full-stage view (the hero slime) covers the whole screen, so it draws at 1.25x at most.
      let ratio = slow ? 1 : Math.min(devicePixelRatio, stageTop ? 1.25 : 1.5), frames = 0, spent = 0;
      renderer.setPixelRatio(ratio); // ponytail: 1.5 is sharp enough for soft toys and halves the fill cost of 2
      // Only three's own built-in shaders run here; checking them makes every compile block the page while scrolling.
      renderer.debug.checkShaderErrors = false;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.NeutralToneMapping;
      Object.assign(renderer.domElement.style, { display: "block", width: "100%", height: "100%" });
      el!.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.55;
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight("#ffffff", "#b9b1a4", 0.9));
      const sun = new THREE.DirectionalLight("#fffaf2", 2);
      sun.castShadow = true;
      sun.shadow.mapSize.set(512, 512);
      sun.shadow.radius = 4;
      scene.add(sun, sun.target);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

      let mixer: THREE.AnimationMixer | null = null;
      let fit = () => {}, tick = (dt: number) => void dt;
      const draw = () => renderer.render(scene, camera);

      const size = () => {
        const w = el!.clientWidth, h = el!.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        fit();
        if (!raf) draw();
      };
      const ro = new ResizeObserver(size);
      ro.observe(el!);

      render = (now: number) => {
        raf = 0;
        if (slow && last && now - last < 30) { raf = requestAnimationFrame(render!); return; } // ponytail: 30fps cap, smooth enough for soft toys
        if (last && ratio > 1 && ++frames <= 90) {
          spent += now - last;
          if (frames === 90 && spent / 90 > 25) renderer.setPixelRatio((ratio = 1));
        }
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        tick(dt);
        mixer?.update(dt);
        face?.(dt);
        sway?.(dt);
        draw();
        if (visible() && !reduced) raf = requestAnimationFrame(render!);
        else last = 0;
      };

      // The models ship Meshopt-compressed (public/models), so the loader needs the decoder.
      new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(src, (gltf) => {
        if (!alive) return;
        const model = gltf.scene;
        model.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
        scene.add(model);

        // `turn`: the object leans toward the pointer, eased, as if it noticed you. The clips move the parts
        // inside the model, so turning the model itself never fights them.
        if (turn) {
          const lean = new THREE.Vector2(), want = new THREE.Vector2();
          const onLean = (e: PointerEvent) => {
            const r = el!.getBoundingClientRect();
            want.set(
              THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1),
              THREE.MathUtils.clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2), -1, 1),
            );
          };
          addEventListener("pointermove", onLean, { passive: true });
          offs.push(() => removeEventListener("pointermove", onLean));
          sway = (dt) => {
            lean.lerp(want, 1 - Math.exp(-dt * 4));
            model.rotation.set(lean.y * 0.22, lean.x * 0.6, 0);
          };
        }

        // The slime's eyes (rangkul-slime.glb): each has Open / Closed / Happy... shapes its clips switch by
        // scale, and an iris mesh no clip moves. After the mixer runs, `eyes` overrides the shapes and
        // `look` slides the irises toward the pointer, eased.
        const part = (n: string) => model.getObjectByName(n);
        const sides = (["L", "R"] as const).map((k) => ({
          open: part(`Eye_${k}_Open`), closed: part(`Eye_${k}_Closed`),
          rest: ["Happy", "Heart", "Star"].map((v) => part(`Eye_${k}_${v}`)).filter(Boolean) as THREE.Object3D[],
          iris: part(`Eye_${k}_Iris`), home: part(`Eye_${k}_Iris`)?.position.clone(),
        }));
        const ball = part("Eye_L_Ball") as THREE.Mesh | undefined;
        if (ball && sides[0].iris) {
          ball.geometry.computeBoundingBox();
          const reach = ball.geometry.boundingBox!.getSize(new THREE.Vector3()).x * ball.scale.x * 0.2;
          const gaze = new THREE.Vector2(), aim = new THREE.Vector2();
          const onMove = (e: PointerEvent) => {
            const r = el!.getBoundingClientRect();
            aim.set(
              THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2), -1, 1),
              THREE.MathUtils.clamp(-(e.clientY - (r.top + r.height * 0.45)) / (innerHeight / 2), -1, 1),
            );
          };
          addEventListener("pointermove", onMove, { passive: true });
          offs.push(() => removeEventListener("pointermove", onMove));
          const shut = (s: (typeof sides)[number], closed: boolean) => {
            s.open?.scale.setScalar(closed ? 1e-4 : 1);
            s.closed?.scale.setScalar(closed ? 1 : 1e-4);
            s.rest.forEach((o) => o.scale.setScalar(1e-4));
          };
          let blink = 0;
          face = (dt = 1) => {
            const m = eyesRef.current;
            blink = (blink + dt) % 4.2;
            // Following the pointer needs open eyes (a clip's happy ^^ hides the irises), with a blink now and then.
            if (m === "open" && lookRef.current) sides.forEach((s) => shut(s, blink < 0.13));
            if (m === "closed") sides.forEach((s) => shut(s, true));
            if (m === "peek") { shut(sides[0], true); shut(sides[1], false); }
            gaze.lerp(lookRef.current ? aim : new THREE.Vector2(), 1 - Math.exp(-dt * 9));
            for (const s of sides) if (s.iris && s.home) s.iris.position.set(s.home.x + gaze.x * reach, s.home.y + gaze.y * reach * 0.75, s.home.z);
          };
        }

        // Frame the object whatever its size, with room for its animation.
        const box = new THREE.Box3().setFromObject(model);
        const c = box.getCenter(new THREE.Vector3());
        const r = box.getSize(new THREE.Vector3()).length() / 2;
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(r * 12, r * 12), new THREE.ShadowMaterial({ opacity: 0.14 }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = box.min.y;
        ground.receiveShadow = true;
        scene.add(ground);
        sun.position.set(c.x - r * 3, c.y + r * 5, c.z + r * 3.5); // top left, like the CSS shadows
        sun.target.position.copy(c);
        Object.assign(sun.shadow.camera, { left: -r * 2, right: r * 2, top: r * 2, bottom: -r * 2, near: r, far: r * 14 });
        sun.shadow.camera.updateProjectionMatrix();
        const aim = c.clone().setY(c.y - r * lift);
        fit = stageTop ? () => {
          const h = stageTop / 0.42, yc = 0.3 * h;
          const d = h / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
          camera.position.set(0, yc + 0.27, d);
          camera.lookAt(0, yc, 0);
          camera.near = d / 50;
          camera.far = d * 10;
          camera.updateProjectionMatrix();
          const p = new THREE.Vector3(0, stageTop, 0).project(camera);
          anchorRef.current?.((p.x + 1) / 2 * el!.clientWidth, (1 - p.y) / 2 * el!.clientHeight);
        } : () => {
          const d = (r * 1.2) / zoom / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);
          camera.position.copy(aim).addScaledVector(new THREE.Vector3(0, tilt, 1).normalize(), d);
          camera.lookAt(aim);
          camera.near = d / 50;
          camera.far = d * 10;
          camera.updateProjectionMatrix();
        };

        // Clips that each pose the whole rig must always add up to full weight, or the rest pose
        // (every face at once, on the slime) shows through. So every change is a matched crossfade.
        mixer = new THREE.AnimationMixer(model);
        const act = (n: string) => {
          const clip = THREE.AnimationClip.findByName(gltf.animations, n);
          return clip ? mixer!.clipAction(clip) : null;
        };
        let looping: THREE.AnimationAction[] = [];
        let wanted = moodRef.current ? [moodRef.current] : loop;
        let current: THREE.AnimationAction | null = null;
        const playLoops = (names: string[], fade: number) => {
          const next = names.map(act).filter((a): a is THREE.AnimationAction => !!a);
          looping.filter((a) => !next.includes(a)).forEach((a) => a.fadeOut(fade));
          for (const a of next) {
            if (looping.includes(a) && a.isRunning()) continue;
            a.reset().setLoop(THREE.LoopRepeat, Infinity);
            if (fade && looping.length) a.fadeIn(fade);
            a.play();
          }
          looping = next;
        };
        const once = (n: string) => {
          const a = act(n);
          if (!a || current) return;
          a.reset().setLoop(THREE.LoopOnce, 1);
          a.clampWhenFinished = true;
          if (looping.length) { looping.forEach((l) => l.fadeOut(0.2)); a.fadeIn(0.2); }
          a.play();
          current = a;
          looping = [];
        };
        mixer.addEventListener("finished", (e) => {
          if (e.action !== current) return;
          const done = current;
          current = null;
          looping = [done]; // hand over from the held last frame
          playLoops(wanted, 0.3);
        });
        let since = 0;
        if (every) tick = (dt) => { since += dt; if (since > every[1] && !current) { since = 0; once(every[0]); } };
        let held = !!intro && !reduced && holdRef.current;
        api.current = {
          face: () => { if (reduced) { face?.(); draw(); } else kick(); },
          release: () => { if (held) { held = false; model.visible = true; once(intro!); kick(); } },
          tap: () => { if (tap && !reduced) { once(tap); kick(); } },
          mood: (m) => {
            wanted = [m];
            if (!current) playLoops(wanted, reduced ? 0 : FADE);
            if (reduced) { mixer!.update(1); draw(); } else kick();
          },
        };

        if (held) model.visible = false; // nothing to show until the intro starts
        else if (intro && !reduced) once(intro);
        else playLoops(wanted, 0);
        size();
        mixer.update(reduced ? 1 : 0);
        draw();
        kick();
        built();
      }, undefined, () => { setFailed(true); built(); });

      unmount = () => {
        alive = false;
        offs.splice(0).forEach((off) => off());
        face = sway = null;
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
        render = null;
        api.current = null;
        ro.disconnect();
        mixer?.stopAllAction();
        scene.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
          }
        });
        scene.environment?.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    }

    // Mount when about to scroll in, then keep the view: off screen it only stops drawing. Freeing it and building
    // it again on the way back (new context, model parse, shader compile) was the stall felt mid-scroll.
    // ponytail: one context per view, fine for the landing's dozen models (Chrome allows 16); share one renderer if a page needs more.
    let built = () => {};
    const ready = new Promise<void>((r) => { built = r; });
    const build = () => {
      if (!builders.has(build)) return Promise.resolve(); // unmounted while waiting in line
      if (!unmount) mount();
      return Promise.race([ready, new Promise<void>((r) => setTimeout(r, 1500))]);
    };
    builders.add(build);
    if (line) join(build);
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !unmount) mount(); }, { rootMargin: "35% 0px" });
    const seen = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; kick(); });
    near.observe(el);
    seen.observe(el);
    document.addEventListener("visibilitychange", kick);

    return () => {
      builders.delete(build);
      near.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", kick);
      unmount?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loop and every are compared by value; mood is live via api
  }, [src, intro, tap, tilt, lift, zoom, stageTop, loopKey, everyKey, turn]);

  if (failed) return <>{fallback}</>;
  if (tap) {
    return <div ref={host} role="img" aria-label={label} onClick={() => api.current?.tap()} className={`${className} cursor-pointer`} title="Ketuk aku" />;
  }
  return <div ref={host} role="img" aria-label={label} className={className} />;
}
