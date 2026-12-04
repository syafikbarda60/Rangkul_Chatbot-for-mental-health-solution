"use client";
// Rangkul's own 3D objects (public/models, glbkit): one small WebGL view each, lit up-left like the
// neumorphic UI. Loads as it nears the screen, sleeps off screen, holds still under reduced motion.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface ModelProps {
  src: string;
  label: string;
  fallback: React.ReactNode;
  loop?: string[]; // clips that run all the time
  intro?: string; // played once on load, then the loop
  tap?: string; // played once on click
  every?: [string, number]; // a clip replayed every n seconds
  tilt?: number; // camera height: 0 is eye level
  lift?: number; // moves the object up in its frame, as a share of its size
  zoom?: number; // above 1 frames it tighter
}

export function ModelView({ src, label, fallback, loop = [], intro, tap, every, tilt = 0.2, lift = 0, zoom = 1 }: ModelProps) {
  const host = useRef<HTMLDivElement>(null);
  const onTap = useRef(() => {});
  const [failed, setFailed] = useState(false);
  const loopKey = loop.join();
  const everyKey = every?.join();

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let started = false, onScreen = false, visible = false, raf = 0, last = 0;
    let render = (now: number) => void now, dispose = () => {};

    const kick = () => { if (!raf && !reduced && visible) raf = requestAnimationFrame((t) => render(t)); };

    function mount(el: HTMLDivElement) {
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.NeutralToneMapping;
      Object.assign(renderer.domElement.style, { display: "block", width: "100%", height: "100%" });
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.55;
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight("#ffffff", "#b9b1a4", 0.9));
      const sun = new THREE.DirectionalLight("#fffaf2", 2);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 4;
      scene.add(sun, sun.target);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

      let mixer: THREE.AnimationMixer | null = null;
      let fit = () => {}, tick = (dt: number) => void dt;

      const size = () => {
        const w = el.clientWidth, h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        fit();
        if (reduced || !raf) renderer.render(scene, camera);
      };
      const ro = new ResizeObserver(size);
      ro.observe(el);

      render = (now: number) => {
        raf = 0;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        tick(dt);
        mixer?.update(dt);
        renderer.render(scene, camera);
        if (visible && !reduced) raf = requestAnimationFrame((t) => render(t));
        else last = 0;
      };

      new GLTFLoader().load(src, (gltf) => {
        const model = gltf.scene;
        model.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
        scene.add(model);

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
        fit = () => {
          const d = (r * 1.2) / zoom / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect);
          camera.position.copy(aim).addScaledVector(new THREE.Vector3(0, tilt, 1).normalize(), d);
          camera.lookAt(aim);
          camera.near = d / 50;
          camera.far = d * 10;
          camera.updateProjectionMatrix();
        };

        mixer = new THREE.AnimationMixer(model);
        const act = (n: string) => {
          const clip = THREE.AnimationClip.findByName(gltf.animations, n);
          return clip ? mixer!.clipAction(clip) : null;
        };
        const loops = loop.map(act).filter((a): a is THREE.AnimationAction => !!a);
        const startLoops = (fade: number) => loops.forEach((a) => (fade ? a.reset().fadeIn(fade) : a.reset()).play());
        let current: THREE.AnimationAction | null = null;
        const once = (n: string) => {
          const a = act(n);
          if (!a || current) return;
          a.setLoop(THREE.LoopOnce, 1);
          loops.forEach((l) => l.fadeOut(0.15));
          (loops.length ? a.reset().fadeIn(0.15) : a.reset()).play();
          current = a;
        };
        mixer.addEventListener("finished", (e) => {
          if (e.action !== current) return;
          current = null;
          startLoops(0.3);
        });
        let since = 0;
        if (every) tick = (dt) => { since += dt; if (since > every[1] && !current) { since = 0; once(every[0]); } };
        onTap.current = () => { if (tap && !reduced) { once(tap); kick(); } };

        if (intro && !reduced) once(intro);
        else startLoops(0);
        size();
        mixer.update(0);
        renderer.render(scene, camera);
        kick();
      }, undefined, () => setFailed(true));

      dispose = () => {
        cancelAnimationFrame(raf);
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
        renderer.domElement.remove();
      };
    }

    // Start near the screen, run only while on it.
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      visible = onScreen && !document.hidden;
      if (e.isIntersecting && !started) { started = true; mount(el); }
      kick();
    }, { rootMargin: "240px" });
    io.observe(el);
    const onVis = () => { visible = onScreen && !document.hidden; kick(); };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loop and every are compared by value
  }, [src, intro, tap, tilt, lift, zoom, loopKey, everyKey]);

  if (failed) return <>{fallback}</>;
  if (tap) {
    return (
      <div ref={host} role="img" aria-label={label} onClick={() => onTap.current()} className="size-full cursor-pointer" title="Ketuk untuk menggerakkan" />
    );
  }
  return <div ref={host} role="img" aria-label={label} className="size-full" />;
}
