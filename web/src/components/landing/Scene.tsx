"use client";
// The landing opener as a pinned scroll scene, after the motion of Shopify Editions' winter page but
// told with Rangkul's own objects: a framed title card on a painted landscape where night falls. Scrolling lets night fall,
// folds the card away, brings the slime forward to wave, then tears the night open onto the
// paper page, where a chapter index docks on the left rail. Under reduced motion it is a still hero.
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import Link from "next/link";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { feel } from "@/lib/emotion";
import { Slime } from "../Slime";
import { buttonVariants } from "../ui/button";

export interface Chapter { id: string; label: string }
export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];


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
function Depth({ day, night, y, scale, night$, className = "", eager }: {
  day: [string, string?]; night: [string, string?, string?]; y: MotionValue<string>; scale?: MotionValue<number>;
  night$: MotionValue<number>; className?: string; eager?: boolean;
}) {
  return (
    <motion.div aria-hidden="true" style={{ y, scale }} className={`absolute inset-x-0 -top-[5%] h-[110%] ${className}`}>
      <Pic src={day[0]} mobile={day[1]} eager={eager} />
      <motion.div style={{ opacity: night$ }} className="absolute inset-0"><Pic src={night[0]} mobile={night[1]} className={night[2]} /></motion.div>
    </motion.div>
  );
}

const SPARKS = ["left-[12%] top-[30%] size-7", "right-[14%] top-[22%] size-9", "right-[22%] top-[58%] size-5"];


export function OpeningScene({ chapters }: { chapters: Chapter[] }) {
  const track = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const still = useMotionValue(0);
  const p = reduced ? still : scrollYProgress;
  const cardOpacity = useTransform(p, [0.1, 0.34], [1, 0]);
  const cardScale = useTransform(p, [0, 0.34], [1, 0.9]);
  const cardY = useTransform(p, [0, 0.34], [0, -70]);
  const cardEvents = useTransform(cardOpacity, (v) => (v < 0.2 ? "none" : "auto"));
  const slimeOpacity = useTransform(p, [0.28, 0.46], [0, 1]);
  const slimeScale = useTransform(p, [0.28, 0.6], [0.6, 1]);
  const slimeY = useTransform(p, [0.6, 1], ["0vh", "-8vh"]);
  const tearY = useTransform(p, [0.64, 1], ["100%", "0%"]);
  const night = useTransform(p, [0.12, 0.42], [0, 1]);
  const skyY = useTransform(p, [0, 1], ["0vh", "-4vh"]);
  const midY = useTransform(p, [0, 1], ["0vh", "5vh"]);
  const midScale = useTransform(p, [0, 1], [1, 1.06]);
  const frontY = useTransform(p, [0, 1], ["0vh", "22vh"]);
  const frontScale = useTransform(p, [0, 1], [1, 1.16]);
  const hint = useTransform(p, [0, 0.08], [1, 0]);
  const [slimeOn, setSlimeOn] = useState(false);
  useMotionValueEvent(p, "change", (v) => { if (v > 0.2) setSlimeOn(true); });

  return (
    <section ref={track} id="pembuka" aria-labelledby="hero-h" className={reduced ? "relative" : "relative h-[260vh]"}>
      <div className="sticky top-0 h-svh overflow-hidden bg-[#151b2b] text-white">
        {/* the painting in three depths; night falls as you scroll, the front leaves pass the camera */}
        <Depth eager day={[`${L}sky-day.webp`, `${L}sky-day-mobile.webp`]} night={[`${L}sky-night.webp`, `${L}sky-night-mobile.webp`]} y={skyY} night$={night} />
        <Depth day={[`${L}mid.webp`]} night={[`${L}mid-night.webp`]} y={midY} scale={midScale} night$={night} className="max-md:hidden" />
        <Depth eager day={[`${L}front.webp`, `${L}front-mobile.webp`]} night={[`${L}front-night.webp`, `${L}front-mobile.webp`, nightTint]} y={frontY} scale={frontScale} night$={night} className="z-[5] origin-bottom" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[6] bg-[url(/landing/shared/grain.webp)] bg-[length:256px] opacity-[0.07] mix-blend-overlay" />

        {slimeOn && (
          <motion.div aria-hidden="true" style={{ opacity: slimeOpacity, scale: slimeScale, y: slimeY }} className="absolute inset-x-4 top-[18%] mx-auto flex h-[60vh] max-w-xl flex-col items-center max-md:top-[22%]">
            <p className="rounded-2xl rounded-bl-sm bg-background px-4 py-2.5 text-sm font-medium text-ink shadow-lg">Hai, aku Rangkul. Aku menemanimu sepanjang minggu.</p>
            <div className="w-full flex-1"><Slime mood="Happy" zoom={1.15} lift={0.05} /></div>
            {SPARKS.map((c, i) => (
              <motion.img key={c} src="/landing/shared/sparkle.svg" alt="" className={`absolute ${c}`}
                initial={{ scale: 0, rotate: 0 }} animate={reduced ? { scale: 1 } : { scale: [0, 1, 0], rotate: [0, 90] }}
                transition={{ duration: 1.6, delay: 0.4 + i * 0.5, repeat: reduced ? 0 : Infinity, repeatDelay: 1.8 }} />
            ))}
          </motion.div>
        )}

        <motion.div style={{ opacity: cardOpacity, scale: cardScale, y: cardY, pointerEvents: cardEvents }} className="absolute inset-0 z-10 grid place-items-center px-5 pt-14">
          <div className="w-full max-w-[23rem] border border-white/30 bg-[#151b2b]/55 p-6 backdrop-blur-[3px]">
            <p className="text-xs font-medium text-white/70">Rangkul · web app untuk mahasiswa</p>
            <h1 id="hero-h" className="mt-4 text-[2.6rem] font-medium leading-[0.98]">
              Planner tugas dan teman <em className="font-serif text-[1.12em] font-normal">curhat</em>
            </h1>
            <p className="mt-5 font-serif text-xl leading-tight text-white/85">Tugas, kalender, jurnal, dan teman curhat AI. Gratis untuk mahasiswa.</p>
            <ol className="mt-6 space-y-0.5 text-[0.95rem]">
              {chapters.map((c, i) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} className="group flex items-baseline gap-2 font-medium transition-colors hover:text-stabilo">
                    {c.label}
                    <span className="flex-1 border-b border-dotted border-white/25 group-hover:border-stabilo/60" />
                    <span className="font-serif text-sm text-white/60">{ROMAN[i]}</span>
                  </a>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/daftar" className={buttonVariants({ size: "sm" })}>Buat akun gratis</Link>
              <Link href="/masuk" className="inline-flex h-8 items-center rounded-full border border-white/30 px-3 text-[0.8rem] font-medium transition-colors hover:bg-white/10">Masuk</Link>
            </div>
          </div>
        </motion.div>

        {!reduced && (
          <motion.p aria-hidden="true" style={{ opacity: hint }} className="absolute inset-x-0 bottom-5 z-10 text-center font-serif text-sm text-white/60">gulir pelan-pelan</motion.p>
        )}

        {/* the night tears open onto the paper page */}
        <motion.div aria-hidden="true" style={{ y: tearY }} className="absolute inset-x-0 bottom-0 z-20">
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
    <nav aria-label="Bab" className={`fixed bottom-6 left-0 top-24 z-30 hidden w-52 flex-col justify-between px-6 transition-opacity duration-500 lg:flex ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <p className="text-lg font-medium leading-[1.05]">Tugas tertata,<br /><em className="font-serif text-[1.15em] font-normal">hati lega.</em></p>
      <ol className="space-y-0.5">
        {chapters.map((c, i) => {
          const on = c.id === active;
          return (
            <li key={c.id}>
              <a href={`#${c.id}`} aria-current={on ? "true" : undefined} className={`flex items-baseline gap-2 text-[0.95rem] font-medium transition-colors duration-300 ${on ? "text-ink" : "text-ink/35 hover:text-ink/70"}`}>
                {c.label}
                <span className={`flex-1 border-b border-dotted ${on ? "border-ink/40" : "border-transparent"}`} />
                <span className="font-serif text-sm">{ROMAN[i]}</span>
              </a>
            </li>
          );
        })}
      </ol>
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
      <div className="neu-inset relative h-72 overflow-hidden rounded-xl bg-[url(/landing/chapters/curhat-stage.webp)] bg-cover bg-center sm:h-80">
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
