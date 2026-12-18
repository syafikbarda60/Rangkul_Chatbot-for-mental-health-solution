"use client";
// The landing opener as a pinned scroll scene, after the motion of Shopify Editions' winter page but
// told with Rangkul's own painting and slime. It starts as the splash (logo, droplet, blue hour into
// day), then scrolling lets night fall, folds the title card away, brings the slime forward to talk,
// and tears the night open onto the paper page, where a chapter index docks on the left rail.
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import Link from "next/link";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { feel } from "@/lib/emotion";
import { Slime } from "../Slime";
import { ModelView } from "./Motion";
import { Fireflies } from "./Play";
import { buttonVariants } from "../ui/button";
import { preloadLanding } from "./preload";

export interface Chapter { id: string; label: string }


const L = "/landing/hero/";
const nightTint = "max-md:brightness-[0.4] max-md:saturate-[0.7]";

function Pic({ src, mobile, eager, className = "" }: { src: string; mobile?: string; eager?: boolean; className?: string }) {
  return (
    <picture>
      {mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
      <img src={src} alt="" decoding="async" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} className={`absolute inset-0 size-full object-cover ${className}`} />
    </picture>
  );
}

// One depth of the painting: its day and night versions share brush strokes, so they crossfade in register.
function Depth({ day, night, y, scale, night$, pan, className = "", eager }: {
  day: [string, string?]; night: [string, string?, string?]; y: MotionValue<string>; scale?: MotionValue<number>;
  night$: MotionValue<number>; pan: Pan; className?: string; eager?: boolean;
}) {
  return (
    <motion.div aria-hidden="true" style={{ y, scale }} className={`absolute inset-x-0 -top-[5%] h-[110%] will-change-transform ${className}`}>
      {/* the mouse layer: a little wider than the screen so its edges never show as it slides */}
      <motion.div style={pan} className="absolute -inset-x-[5%] inset-y-0 will-change-transform">
        <Pic src={day[0]} mobile={day[1]} eager={eager} />
        <motion.div style={{ opacity: night$ }} className="absolute inset-0 will-change-[opacity]"><Pic src={night[0]} mobile={night[1]} className={night[2]} /></motion.div>
      </motion.div>
    </motion.div>
  );
}

// The painting answers the mouse like a window: each depth slides against the pointer, the nearer the further.
type Pan = { x: MotionValue<number>; y: MotionValue<number> };
function usePan(mx: MotionValue<number>, my: MotionValue<number>, px: number): Pan {
  return { x: useTransform(mx, (v) => v * -px), y: useTransform(my, (v) => v * -px * 0.5) };
}

const SPARKS = ["left-[38%] top-[52%] size-7", "right-[37%] top-[47%] size-9", "right-[41%] top-[66%] size-5"];

// The splash is the opener's first act (once per browser session, see SPLASH_ONCE in app/layout):
// the logo draws itself where the slime's Intro droplet starts, its dot becomes the droplet, the
// blue-hour light fades into the day garden as the trees and leaves slide in, then the title card.
type Phase = "logo" | "word" | "drop" | "reveal" | "title" | "done";
const T: [number, Phase][] = [[900, "word"], [1500, "drop"], [2100, "reveal"], [3000, "title"], [5200, "done"]];
const ORDER: Phase[] = ["logo", "word", "drop", "reveal", "title", "done"];
const DROP_TOP = 3.43; // model units: where the Intro droplet starts (asset notes: 3.2 plus margin)

function LogoDraw({ drop }: { drop: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={`op-logo ${drop ? "op-logo-drop" : ""}`} aria-hidden="true">
      <defs>
        <linearGradient id="op-arm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d5cf5" /><stop offset="1" stopColor="#3346d3" /></linearGradient>
        <linearGradient id="op-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#18c79b" /><stop offset="1" stopColor="#19a2ad" /></linearGradient>
        <linearGradient id="op-sun" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffcb3d" /><stop offset="1" stopColor="#ffad0d" /></linearGradient>
      </defs>
      <g className="op-frame">
        <path className="op-line" pathLength={1} d="M18.8 16.6A22 22 0 0 0 19.6 49.4" fill="none" stroke="url(#op-arm)" strokeWidth={8} strokeLinecap="round" />
        <path className="op-line op-line-r" pathLength={1} d="M45.2 16.6A22 22 0 0 1 44.4 49.4" fill="none" stroke="url(#op-arm)" strokeWidth={8} strokeLinecap="round" />
        <g className="op-body">
          <path d="M19.3 31.4C19.3 39.6 24.6 43.2 32 43.2S44.7 39.6 44.7 31.4" fill="none" stroke="url(#op-body)" strokeWidth={4.2} strokeLinecap="round" />
          <path d="M24.6 41.2C27 43.6 26.9 50 21.7 54.2Q32 57.4 42.3 54.2C37.1 50 37 43.6 39.4 41.2Z" fill="url(#op-body)" />
        </g>
        <path className="op-arc" pathLength={1} d="M23.6 11.6Q32 6.6 40.4 11.6" fill="none" stroke="url(#op-sun)" strokeWidth={4.6} strokeLinecap="round" />
      </g>
      {/* the head: it becomes the slime's droplet */}
      <circle className="op-dot" cx="32" cy="32.4" r="7" fill="url(#op-arm)" />
    </svg>
  );
}

export function OpeningScene({ chapters }: { chapters: Chapter[] }) {
  const track = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const still = useMotionValue(0);
  const p = reduced ? still : scrollYProgress;
  // The pointer across the screen, -0.5 to 0.5, eased; still on touch screens and under reduced motion.
  const mx = useSpring(0, { stiffness: 45, damping: 16 }), my = useSpring(0, { stiffness: 45, damping: 16 });
  useEffect(() => {
    if (reduced || !matchMedia("(pointer: fine)").matches) return;
    const on = (e: PointerEvent) => { mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); };
    addEventListener("pointermove", on, { passive: true });
    return () => removeEventListener("pointermove", on);
  }, [reduced, mx, my]);
  const skyPan = usePan(mx, my, 10), midPan = usePan(mx, my, 24), frontPan = usePan(mx, my, 48);
  const cardOpacity = useTransform(p, [0.1, 0.34], [1, 0]);
  const cardScale = useTransform(p, [0, 0.34], [1, 0.9]);
  const cardY = useTransform(p, [0, 0.34], [0, -70]);
  const cardEvents = useTransform(cardOpacity, (v) => (v < 0.2 ? "none" : "auto"));
  const slimeScale = useTransform(p, [0.25, 0.6], [1, 1.35]);
  const side = useTransform(p, [0.22, 0.45], [1, 0]); // beside the card, then to the middle to talk
  const slimeY = useTransform(p, [0.25, 0.6, 1], ["0vh", "-12vh", "-16vh"]);
  const talk = useTransform(p, [0.3, 0.44], [0, 1]);
  const tearY = useTransform(p, [0.64, 1], ["100%", "0%"]);
  const night = useTransform(p, [0.12, 0.42], [0, 1]);
  const skyY = useTransform(p, [0, 1], ["0vh", "-4vh"]);
  const midY = useTransform(p, [0, 1], ["0vh", "5vh"]);
  const midScale = useTransform(p, [0, 1], [1, 1.06]);
  const frontY = useTransform(p, [0, 1], ["0vh", "22vh"]);
  const frontScale = useTransform(p, [0, 1], [1, 1.16]);
  const hint = useTransform(p, [0, 0.08], [1, 0]);
  const [happy, setHappy] = useState(false);
  useMotionValueEvent(p, "change", (v) => setHappy(v > 0.3));

  // "intro" only when the head script marked this load for it (first visit this session, motion allowed).
  const [mode, setMode] = useState<"intro" | "plain" | null>(null);
  const [phase, setPhase] = useState<Phase>("logo");
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState(0);
  const skipRef = useRef(() => {});
  useEffect(() => {
    const html = document.documentElement;
    const intro = "intro" in html.dataset;
    // One-time read of the head script's mark, an external flag, so setState here is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(intro ? "intro" : "plain");
    if (!intro) {
      setPhase("done");
      const later = setTimeout(() => void preloadLanding(), 1200); // no splash this time: load the rest quietly
      return () => clearTimeout(later);
    }
    try { sessionStorage.setItem("rk-splash", "1"); } catch { /* storage off: it simply plays again */ }
    // The logo holds on its wordmark until the whole page has loaded (at least the usual beat, at most 8 s),
    // then the rest of the opener plays on the same timings.
    const [[wordAt], ...rest] = T;
    const timers = [setTimeout(() => setPhase("word"), wordAt)];
    let started = false;
    const play = () => {
      if (started) return;
      started = true;
      rest.forEach(([ms, ph]) => timers.push(setTimeout(() => setPhase(ph), ms - rest[0][0])));
    };
    Promise.all([preloadLanding(setLoaded), new Promise((r) => setTimeout(r, rest[0][0]))]).then(play);
    timers.push(setTimeout(play, 8000));
    const skip = () => { started = true; timers.forEach(clearTimeout); setPhase("done"); };
    const keys = (e: KeyboardEvent) => { if (["ArrowDown", "PageDown", " ", "End"].includes(e.key)) skip(); };
    addEventListener("wheel", skip, { passive: true });
    addEventListener("touchmove", skip, { passive: true });
    addEventListener("keydown", keys);
    skipRef.current = skip;
    return () => {
      started = true;
      timers.forEach(clearTimeout);
      removeEventListener("wheel", skip);
      removeEventListener("touchmove", skip);
      removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    if (phase !== "done") return;
    const d = document.documentElement.dataset;
    if ("intro" in d) { d.splashed = ""; delete d.intro; } // splashed first, or the CSS splash would replay
  }, [phase]);
  const at = (q: Phase) => ORDER.indexOf(phase) >= ORDER.indexOf(q);
  const splash = mode !== "plain" && !at("reveal"); // server-rendered too; CSS shows it only on an intro load

  return (
    <section ref={track} id="pembuka" aria-labelledby="hero-h" data-phase={phase} className={`opener ${reduced ? "relative" : "relative h-[260vh]"}`}>
      <div className="sticky top-0 h-svh overflow-hidden bg-[#151b2b] text-white">
        {/* the painting in three depths; night falls as you scroll, the front leaves pass the camera */}
        <Depth eager day={[`${L}sky-day.webp`, `${L}sky-day-mobile.webp`]} night={[`${L}sky-night.webp`, `${L}sky-night-mobile.webp`]} y={skyY} night$={night} pan={skyPan} />
        {/* the splash's blue hour, painted with the day sky's strokes, so only the light changes */}
        <div aria-hidden="true" className="op-blue absolute inset-0 z-[1]">
          <Pic eager src="/landing/splash/splash-bg.webp" mobile="/landing/splash/splash-bg-mobile.webp" />
        </div>
        <div className="op-mid absolute inset-0 z-[2]">
          <Depth day={[`${L}mid.webp`]} night={[`${L}mid-night.webp`]} y={midY} scale={midScale} night$={night} pan={midPan} className="max-md:hidden" />
        </div>
        <Fireflies night={night} />

        {mode && (
          <motion.div aria-hidden="true" style={{ scale: slimeScale, y: slimeY, "--k": side } as never} className="absolute inset-0 z-[3] origin-[50%_80%] will-change-transform">
           <div className="op-slime absolute inset-0">
            <Slime
              mood={happy ? "Happy" : "Idle"}
              intro={mode === "intro" ? "Intro" : "Greet"}
              hold={mode === "intro" && !at("drop")}
              stage={{ top: DROP_TOP, onAnchor: (x, y) => setAnchor({ x, y }) }}
              tap=""
              label=""
            />
            <motion.div style={{ opacity: talk }} className="absolute inset-x-0 top-[54%] flex justify-center px-4">
              {/* the slime layer scales up to ~1.35x on scroll: the bubble keeps to 70vw so it stays inside a phone screen */}
              <p className="max-w-[70vw] text-balance rounded-2xl rounded-bl-sm bg-background px-4 py-2.5 text-center text-sm font-medium text-ink shadow-lg md:max-w-none">Hai, aku Rangkul. Aku menemanimu sepanjang minggu.</p>
            </motion.div>
            <motion.div style={{ opacity: talk }}>
              {SPARKS.map((c, i) => (
                <motion.img key={c} src="/landing/shared/sparkle.svg" alt="" className={`absolute ${c}`}
                  initial={{ scale: 0, rotate: 0 }} animate={reduced ? { scale: 1 } : { scale: [0, 1, 0], rotate: [0, 90] }}
                  transition={{ duration: 1.6, delay: 0.4 + i * 0.5, repeat: reduced ? 0 : Infinity, repeatDelay: 1.8 }} />
              ))}
            </motion.div>
           </div>
          </motion.div>
        )}

        {/* more of the evening: a paper plane crossing the sky, a lantern that lights as night falls */}
        {mode && !reduced && (
          <div aria-hidden="true" className="op-plane pointer-events-none absolute left-0 top-[8%] z-[4] size-28 sm:size-32">
            <ModelView src="/models/paper-plane.glb" label="" loop={["Fly"]} tilt={0.1} fallback={null} />
          </div>
        )}
        {mode && (
          <motion.div aria-hidden="true" style={{ opacity: night }} className="pointer-events-none absolute bottom-[12%] right-[5%] z-[4] size-36 max-md:hidden">
            <ModelView src="/models/lantern.glb" label="" loop={["Glow", "Sway"]} tilt={0.15} fallback={null} />
          </motion.div>
        )}

        <div className="op-front absolute inset-0 z-[5]">
          <Depth eager day={[`${L}front.webp`, `${L}front-mobile.webp`]} night={[`${L}front-night.webp`, `${L}front-mobile.webp`, nightTint]} y={frontY} scale={frontScale} night$={night} pan={frontPan} className="origin-bottom" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6] bg-[url(/landing/shared/grain.webp)] bg-[length:256px] opacity-[0.05]" />

        {/* The title set like a cover across the painting: the slime lands between its two lines. */}
        <motion.div style={{ opacity: cardOpacity, scale: cardScale, y: cardY, pointerEvents: cardEvents }} className="absolute inset-0 z-10 will-change-transform">
          <div className="op-title relative h-full [text-shadow:0_2px_28px_rgb(21_27_43/0.45)]">
            <div className="wrap pt-24 sm:pt-28">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/85">Rangkul · web app untuk minggu yang sibuk</p>
              <h1 id="hero-h" className="mt-3 text-[clamp(2.8rem,7.2vw,7.4rem)] font-medium leading-[0.92]">
                <span className="block">Planner task</span>
                <span className="block md:pr-[3vw] md:text-right">dan teman <em className="font-script text-[1.12em] font-normal not-italic text-stabilo">curhat</em></span>
              </h1>
            </div>
            <div className="mt-5 md:absolute md:inset-x-0 md:bottom-[7vh] md:mt-0">
              <div className="wrap flex items-end justify-between gap-8">
                <div className="max-w-sm rounded-2xl border border-white/25 bg-[#151b2b]/45 p-5 backdrop-blur-[3px] [text-shadow:none]">
                  <p className="text-lg leading-snug text-white/90">Task, kalender, jurnal, dan teman curhat AI. Gratis untuk siapa saja.</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/daftar" className={buttonVariants({ size: "sm" })}>Buat akun gratis</Link>
                    <Link href="/masuk" className="inline-flex h-8 items-center rounded-full border border-white/35 px-3 text-[0.8rem] font-medium transition-colors hover:bg-white/10">Masuk</Link>
                  </div>
                </div>
                <nav aria-label="Isi halaman" className="hidden w-52 lg:block">
                  <p className="font-script text-2xl text-white/85">Daftar isi</p>
                  <ol className="mt-2 space-y-0.5 text-sm">
                    {chapters.map((c) => (
                      <li key={c.id}>
                        <a href={`#${c.id}`} className="group flex items-baseline gap-2 font-medium transition-colors hover:text-stabilo">
                          {c.label}
                          <span className="flex-1 border-b border-dotted border-white/30 group-hover:border-stabilo/60" />
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              </div>
            </div>
          </div>
        </motion.div>

        {splash && (
          <div className="op-splash absolute inset-0 z-30">
            <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: anchor?.x ?? "50%", top: anchor?.y ?? "38%" }}>
              <LogoDraw drop={at("drop")} />
              {/* eslint-disable-next-line @next/next/no-img-element -- the outlined wordmark, part of the splash */}
              <img src="/landing/brand/wordmark-white.svg" alt="" className={`op-word absolute left-1/2 top-full mt-5 w-[clamp(150px,15vw,210px)] max-w-none -translate-x-1/2 ${at("word") && !at("drop") ? "opacity-100" : "opacity-0"}`} />
            </div>
            <div aria-hidden="true" className={`absolute bottom-12 left-1/2 h-0.5 w-40 -translate-x-1/2 overflow-hidden rounded-full bg-white/15 transition-opacity duration-500 ${at("drop") ? "opacity-0" : "opacity-100"}`}>
              <div className="h-full origin-left bg-[#f5e663] transition-transform duration-300" style={{ transform: `scaleX(${loaded})` }} />
            </div>
            <button type="button" onClick={() => skipRef.current()} className="absolute right-4 top-4 min-h-11 rounded-full border border-white/35 bg-[#151b2b]/35 px-4 text-sm font-medium backdrop-blur-sm sm:right-8 sm:top-6">Lewati</button>
          </div>
        )}

        {!reduced && at("done") && (
          <motion.p aria-hidden="true" style={{ opacity: hint }} className="absolute inset-x-0 bottom-5 z-10 text-center font-script text-xl text-white/75">gulir pelan-pelan</motion.p>
        )}

        {/* the night tears open onto the paper page */}
        <motion.div aria-hidden="true" style={{ y: tearY }} className="absolute inset-x-0 bottom-0 z-20 will-change-transform">
          <picture>
            <source media="(max-width: 767px)" srcSet={`${L}torn-edge-mobile.webp`} />
            <img src={`${L}torn-edge.webp`} alt="" loading="lazy" className="block w-full" />
          </picture>
          <div className="-mt-px h-[14vh] bg-background" />
        </motion.div>
      </div>
    </section>
  );
}

/** The chapter index, docked on the left once the opener has torn away; the chapter in view is lit. */
export function ChapterRail({ chapters }: { chapters: Chapter[] }) {
  const [active, setActive] = useState(chapters[0]?.id);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    chapters.forEach((c) => { const el = document.getElementById(c.id); if (el) io.observe(el); });
    const body = document.getElementById("isi-bab");
    const dock = new IntersectionObserver(([e]) => setShown(e.isIntersecting), { rootMargin: "0px 0px -35% 0px" });
    if (body) dock.observe(body);
    return () => { io.disconnect(); dock.disconnect(); };
  }, [chapters]);

  return (
    <nav aria-label="Bab" className={`fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-center gap-9 pl-8 pr-6 pt-16 transition-opacity duration-500 lg:flex ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <p className="font-script text-[2.1rem] leading-[1.05]">Plan it.<br />Feel it.<br /><span className="bg-[linear-gradient(transparent_58%,var(--color-stabilo-wash)_58%)] px-0.5 text-pen">Live it.</span></p>
      <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">Daftar isi</p>
      <ol className="space-y-1.5">
        {chapters.map((c) => {
          const on = c.id === active;
          return (
            <li key={c.id}>
              <a href={`#${c.id}`} aria-current={on ? "true" : undefined} className={`flex items-baseline gap-2.5 text-lg font-medium transition-[color,transform] duration-300 ${on ? "translate-x-1.5 text-ink" : "text-ink/40 hover:text-ink/75"}`}>
                {c.label}
                <span className={`flex-1 border-b border-dotted ${on ? "border-ink/40" : "border-transparent"}`} />
              </a>
            </li>
          );
        })}
      </ol>
      </div>
    </nav>
  );
}

const TRY = ["Aku cemas besok presentasi", "Capek banget begadang terus", "Akhirnya lulus sidang!", "Makasih ya, Rangkul"];

/** Type a feeling, watch the slime answer: the same reading curhat uses (lib/emotion). */
export function SlimeDemo() {
  const [text, setText] = useState("");
  const draft = useDeferredValue(text).trim();
  const f = feel(draft);
  const mood = draft ? (f.mood === "Listening" ? "Reading" : f.mood) : "Idle";
  return (
    <div className="neu-raised rounded-2xl p-3">
      <div className="neu-inset relative isolate h-72 overflow-hidden rounded-xl sm:h-80">
        {/* eslint-disable-next-line @next/next/no-img-element -- static painted stage, loads as the chapter nears */}
        <img src="/landing/chapters/curhat-stage.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 size-full object-cover" />
        <Slime mood={mood} greet={false} zoom={1.2} lift={0.12} />
        <p aria-live="polite" className="neu-raised-sm absolute left-3 top-3 max-w-[80%] rounded-2xl rounded-bl-sm bg-background px-3.5 py-2 text-sm font-medium">
          {draft ? f.line : "Coba tulis perasaanmu di bawah."}
        </p>
        {f.heard && <p className="absolute bottom-3 right-3 rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">kamu terdengar {f.heard}</p>}
      </div>
      <label className="mt-3 block">
        <span className="sr-only">Tulis perasaanmu</span>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={140} placeholder="Hari ini aku merasa..." className="neu-inset h-11 w-full rounded-xl bg-transparent px-4 text-sm outline-none placeholder:text-ink-soft focus-visible:shadow-[inset_3px_3px_6px_var(--neu-lo),inset_-3px_-3px_6px_var(--neu-hi),0_0_0_2px_var(--pen)]" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        {TRY.map((t) => (
          <button key={t} type="button" onClick={() => setText(t)} className="neu-raised-sm rounded-full px-3 py-1 text-xs font-medium text-ink-soft transition-colors hover:text-pen active:neu-pressed">{t}</button>
        ))}
      </div>
    </div>
  );
}
