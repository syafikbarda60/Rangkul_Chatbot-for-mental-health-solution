"use client";
// The landing's interactions: each answers something the visitor does. The fact notes gather onto a
// planner board as you scroll, tasks tick off with a little burst, the heavy Thursday spreads out when asked, a tapped mood
// moves today's point on the graph, and fireflies scatter from the pointer at night. Transforms only, so
// they stay cheap; all of it rests under reduced motion.
import { AnimatePresence, LayoutGroup, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

const C = { basdat: "#3346d3", stat: "#1f6e4c", web: "#b0548a", org: "#c77a12" };
const SPRING = { type: "spring", stiffness: 380, damping: 30 } as const;

// Where each note is tossed from (vw/vh away from its slot), how it spins and flips on the way, and its tilt once pinned.
const TOSS = [
  { x: -38, y: -70, r: -70, ry: 60, end: -2 },
  { x: 18, y: 85, r: 55, ry: -70, end: 1.5 },
  { x: -22, y: 95, r: -40, ry: 80, end: -1 },
  { x: 40, y: -80, r: 85, ry: -55, end: 2.5 },
];
// Soft extruded shapes drifting past at three depths: farther ones smaller, slower and fainter (left in vw, travel in
// vh). Some carry a dot of accent colour, as if a button had come loose from the app.
const SCRAPS = [
  { l: 6, w: 30, h: 30, d: 0.5, spin: 160, r: "rounded-xl", dot: "bg-stabilo", z: "z-0", o: 0.6 },
  { l: 22, w: 18, h: 18, d: 0.35, spin: -220, r: "rounded-full", dot: "", z: "z-0", o: 0.5 },
  { l: 46, w: 40, h: 16, d: 0.45, spin: 200, r: "rounded-full", dot: "bg-pen", z: "z-0", o: 0.55 },
  { l: 70, w: 34, h: 34, d: 0.6, spin: -140, r: "rounded-2xl", dot: "", z: "z-0", o: 0.6 },
  { l: 88, w: 20, h: 20, d: 0.4, spin: 260, r: "rounded-full", dot: "bg-redink", z: "z-0", o: 0.5 },
  { l: 10, w: 72, h: 72, d: 1.5, spin: -90, r: "rounded-[22px]", dot: "bg-mint-deep", z: "z-20", o: 1 },
  { l: 82, w: 58, h: 58, d: 1.7, spin: 120, r: "rounded-full", dot: "bg-stabilo", z: "z-20", o: 1 },
  { l: 56, w: 90, h: 34, d: 1.25, spin: -160, r: "rounded-full", dot: "", z: "z-20", o: 1 },
];

/** A soft shape drifting through the scene; the near ones rush past in front of the board. */
function Scrap({ s, p }: { s: (typeof SCRAPS)[number]; p: MotionValue<number> }) {
  const y = useTransform(p, [0, 1], [`${60 * s.d}vh`, `${-140 * s.d}vh`]);
  const rotate = useTransform(p, [0, 1], [0, s.spin]);
  return (
    <motion.span aria-hidden="true" style={{ y, rotate, left: `${s.l}vw`, width: s.w, height: s.h, opacity: s.o }} className={`neu-raised pointer-events-none absolute top-full grid place-items-center ${s.r} ${s.z}`}>
      {s.dot && <span className={`size-2 rounded-full ${s.dot}`} />}
    </motion.span>
  );
}

/** One fact note: tossed in from off screen, it tumbles, swings past its slot and settles; then the pin goes in. */
function BoardNote({ f, look, i, p }: { f: { k: string; d: string }; look: string; i: number; p: MotionValue<number> }) {
  const s = TOSS[i % TOSS.length];
  const from = 0.14 + i * 0.12, to = from + 0.3;
  const t = useTransform(p, [from, to], [0, 1], { clamp: true });
  // ease-out: fast through the air, soft at the board, with a small overshoot past the slot
  const x = useTransform(t, [0, 0.75, 0.9, 1], [`${s.x}vw`, `${-s.x * 0.04}vw`, `${s.x * 0.015}vw`, "0vw"]);
  const y = useTransform(t, [0, 0.75, 0.9, 1], [`${s.y}vh`, `${-s.y * 0.03}vh`, `${s.y * 0.01}vh`, "0vh"]);
  const rotate = useTransform(t, [0, 0.45, 0.8, 1], [s.r, -s.r * 0.35, s.end - s.r * 0.06, s.end]);
  const rotateY = useTransform(t, [0, 0.6, 1], [s.ry, -s.ry * 0.2, 0]);
  const scale = useTransform(t, [0, 0.7, 0.88, 1], [1.7, 1.04, 0.97, 1]);
  // lifted high off the board in the air, then pressed down to a soft resting extrusion
  const shadow = useTransform(t, [0, 0.8, 1], ["26px 26px 48px var(--neu-lo), -26px -26px 48px var(--neu-hi)", "10px 10px 22px var(--neu-lo), -10px -10px 22px var(--neu-hi)", "5px 5px 12px var(--neu-lo), -5px -5px 12px var(--neu-hi)"]);
  const pin = useTransform(p, [to + 0.02, to + 0.06], [0, 1], { clamp: true });
  const pinY = useTransform(pin, [0, 1], [-18, 0]);
  return (
    <motion.div style={{ x, y, rotate, rotateY, scale, boxShadow: shadow, transformPerspective: 900 }} className="relative z-10 rounded-2xl bg-[var(--neu-bg)] px-5 pb-5 pt-7 will-change-transform">
      {/* the pin: a raised button with the note's colour in its centre */}
      <motion.span aria-hidden="true" style={{ opacity: pin, y: pinY }} className="neu-raised-sm absolute left-1/2 top-2 grid size-5 -translate-x-1/2 place-items-center rounded-full">
        <span className={`size-2 rounded-full ${look}`} />
      </motion.span>
      <span aria-hidden="true" className={`mb-3 block h-1.5 w-8 rounded-full ${look}`} />
      <dt className="font-display text-[2.2rem] font-semibold leading-none text-ink">{f.k}</dt>
      <dd className="mt-2 text-sm leading-snug text-ink/75">{f.d}</dd>
    </motion.div>
  );
}

/** The facts as notes tossed across the page. The scene holds while you scroll about two screens: the planner
 *  board swings up from flat, scraps of paper drift past at three depths, the notes tumble in one by one and get
 *  pinned, then a marker writes the board's title and rings the last note. Scrubbed, so scrolling back up throws
 *  them all off again. Under reduced motion it is simply the pinned board. */
export function FactNotes({ facts, looks }: { facts: { k: string; d: string }[]; looks: string[] }) {
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 0.6", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 110, damping: 24, restDelta: 0.0005 });
  const still = useMotionValue(1);
  const p = reduced ? still : smooth;
  const rotateX = useTransform(p, [0, 0.22], [58, 0], { clamp: true });
  const boardY = useTransform(p, [0, 0.22], ["18vh", "0vh"], { clamp: true });
  const boardScale = useTransform(p, [0, 0.22], [0.78, 1], { clamp: true });
  const write = useTransform(p, [0.86, 0.94], [0, 1], { clamp: true });
  const title = useTransform(write, (v) => `inset(0 ${100 - v * 100}% 0 0)`);
  const ring = useTransform(p, [0.93, 1], [0, 1], { clamp: true });
  return (
    <div ref={track} className={reduced ? "" : "h-[260vh]"}>
      <div className={`flex items-center ${reduced ? "" : "sticky top-0 h-dvh"}`}>
        {!reduced && SCRAPS.map((s, i) => <Scrap key={i} s={s} p={p} />)}
        <div className="relative w-full [perspective:1400px]">
          <motion.div style={{ rotateX, y: boardY, scale: boardScale }} className="origin-bottom">
            <div className="neu-raised rounded-[30px] p-3 sm:p-4">
            <div className="neu-inset rounded-[22px] p-5 sm:p-8">
              <motion.p style={{ clipPath: title }} className="font-script text-4xl text-pen">Minggu ini</motion.p>
              <dl className="relative mt-5 grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-x-8">
                {facts.map((f, i) => <BoardNote key={f.k} f={f} look={looks[i]} i={i} p={p} />)}
                {/* the marker rings the last note */}
                <svg viewBox="0 0 100 60" fill="none" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute -bottom-3 -right-3 z-20 h-[calc(50%+1.5rem)] w-[calc(50%-0.5rem+1.5rem)] lg:h-[calc(100%+1.5rem)] lg:w-[calc(25%-1.5rem+1.5rem)]">
                  <motion.path d="M52 4C20 2 3 14 4 31c1 19 30 26 54 25 24-1 39-11 38-27C95 11 72 2 44 6" stroke="var(--pen)" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ pathLength: ring, opacity: ring }} />
                </svg>
              </dl>
            </div>
            </div>
            {/* the marker tray under the board: a groove with two markers resting in it */}
            <div aria-hidden="true" className="neu-inset-sm mx-auto mt-4 flex h-6 w-2/3 items-center justify-end gap-3 rounded-full px-5">
              <span className="neu-raised-sm flex h-3 w-14 items-center justify-end rounded-full pr-0.5"><span className="h-2 w-3 rounded-full bg-pen" /></span>
              <span className="neu-raised-sm flex h-3 w-12 items-center justify-end rounded-full pr-0.5"><span className="h-2 w-3 rounded-full bg-redink" /></span>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

/** A little burst of dots from a ticked checkbox. */
function Burst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 -ml-[3px] -mt-[3px] size-1.5 rounded-full"
            style={{ background: i % 2 ? "var(--mint-deep)" : "var(--stabilo)" }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * 20, y: Math.sin(a) * 20, opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.55, ease: [0.2, 0.8, 0.3, 1] }}
          />
        );
      })}
    </span>
  );
}

/** The To do list, live: tap a task to tick it off; the count drops, and an empty list cheers. */
export function TaskDemo({ tasks }: { tasks: [string, string, string, string][] }) {
  const [done, setDone] = useState<number[]>([]);
  const left = tasks.length - done.length;
  return (
    <div className="neu-raised rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <p className="font-medium">{left ? "To do" : "Beres semua!"}</p>
        <motion.span key={left} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={SPRING} className={`rounded-full px-2.5 py-0.5 text-xs tabular-nums ${left ? "neu-inset-sm" : "bg-mint text-mint-deep"}`}>
          {left}
        </motion.span>
      </div>
      <ul className="mt-3 space-y-2.5">
        {tasks.map(([t, c, col, due], i) => {
          const on = done.includes(i);
          return (
            <li key={t}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setDone((d) => (on ? d.filter((x) => x !== i) : [...d, i]))}
                className="neu-raised-sm flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-transform duration-150 hover:-translate-y-px active:neu-pressed"
              >
                <span className={`relative grid size-5 shrink-0 place-items-center rounded-full transition-colors ${on ? "bg-mint-deep text-white" : "neu-inset-sm"}`}>
                  <AnimatePresence>{on && <motion.span key="c" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={SPRING}><Icon name="check" size={12} /></motion.span>}</AnimatePresence>
                  {on && <Burst />}
                </span>
                <span className="h-9 w-1 rounded-full transition-opacity" style={{ background: col, opacity: on ? 0.35 : 1 }} />
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm font-medium transition-colors ${on ? "text-ink-soft line-through" : ""}`}>{t}</span>
                  <span className="block text-xs text-ink-soft">{c}</span>
                </span>
                <span className={`text-xs font-medium ${on ? "text-mint-deep" : due.startsWith("lewat") ? "text-redink" : "text-ink-soft"}`}>{on ? "selesai" : due}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-ink-soft">Ketuk task untuk mencentangnya.</p>
    </div>
  );
}

// The demo week: four deadlines pile on Thursday; spread out, the study blocks move to Monday to Wednesday.
const DAYS = [["Sen", "8 Des"], ["Sel", "9 Des"], ["Rab", "10 Des"], ["Kam", "11 Des"], ["Jum", "12 Des"], ["Sab", "13 Des"], ["Min", "14 Des"]];
const B = { s1: C.stat, o1: C.org, b1: C.basdat, s2: C.stat, w1: C.web, o2: C.org, b2: C.basdat };
type Id = keyof typeof B;
const PILED: Id[][] = [["s1"], [], ["o1"], ["b1", "s2", "w1", "o2"], ["b2"], [], []];
const SPREAD: Id[][] = [["s1", "b1"], ["s2"], ["o1", "o2"], ["w1"], ["b2"], [], []];
const BLOCK = 22;

/** The week chart, live: "Ratakan bebanku" slides Thursday's pile out across the week and the badge eases. */
export function WeekDemo() {
  const [flat, setFlat] = useState(false);
  const week = flat ? SPREAD : PILED;
  return (
    <div className="neu-raised rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <p className="font-medium">Beban 7 hari ke depan</p>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={String(flat)} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} transition={SPRING}
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${flat ? "bg-mint text-mint-deep" : "bg-redink-wash text-redink"}`}>
            {flat ? "Ringan" : "Berat"}
          </motion.span>
        </AnimatePresence>
      </div>
      <LayoutGroup>
        <div role="img" aria-label={DAYS.map(([l, d], i) => `${l} ${d}: ${week[i].length} task`).join(", ")} className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {DAYS.map(([label, date], i) => {
            const heavy = week[i].length >= 3;
            return (
              <div key={label} className="neu-inset-sm flex flex-col rounded-2xl px-1 pb-2 pt-2 sm:px-1.5">
                <div className="flex flex-col-reverse gap-1" style={{ height: 4 * (BLOCK + 4) }}>
                  {week[i].map((id) => (
                    <motion.div key={id} layoutId={id} transition={SPRING} className="rounded-lg shadow-[2px_2px_5px_var(--neu-lo),-1px_-1px_3px_var(--neu-hi)]" style={{ height: BLOCK, background: B[id] }} />
                  ))}
                </div>
                <div className="mt-2 text-center leading-tight">
                  <div className={`mx-auto w-fit rounded-md px-1.5 text-xs font-medium transition-colors sm:text-sm ${heavy ? "text-redink" : ""} ${i === 0 ? "bg-stabilo" : ""}`}>{label}</div>
                  <div className="text-[0.7rem] text-ink-soft sm:text-xs">{date}</div>
                  <div className={`mt-0.5 text-[0.65rem] font-medium text-redink transition-opacity sm:text-xs ${heavy ? "" : "opacity-0"}`}>padat</div>
                </div>
              </div>
            );
          })}
        </div>
      </LayoutGroup>
      <button type="button" onClick={() => setFlat((f) => !f)} aria-pressed={flat}
        className={`mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${flat ? "neu-raised-sm text-ink" : "bg-pen text-white hover:bg-pen-deep"}`}>
        <Icon name={flat ? "left" : "spark"} size={14} /> {flat ? "Kembalikan" : "Ratakan bebanku"}
      </button>
    </div>
  );
}

// Today's mood sets the last point of the graph; Rangkul answers each one.
const MOODS: [string, string, number, string][] = [
  ["Cerah", "#f5e663", 20, "Senang dengarnya! Simpan momen ini di jurnal."],
  ["Tenang", "#bfe6d3", 32, "Hari yang tenang. Pertahankan ritmenya."],
  ["Biasa saja", "#d6dcee", 50, "Hari biasa juga layak dicatat."],
  ["Lelah", "#c9cff0", 64, "Istirahat dulu ya, task-nya bisa menunggu sebentar."],
  ["Berat", "#efb8a8", 80, "Mau cerita? Rangkul ada di sini."],
];
const PTS = [[10, 35], [58, 30], [106, 55], [154, 45], [202, 78], [250, 50]];

/** The mood graph, live: tap today's mood and the last point moves to it, with Rangkul's reply. */
export function MoodDemo() {
  const [pick, setPick] = useState(1);
  const [name, color, y, reply] = MOODS[pick];
  return (
    <div className="neu-raised rounded-2xl p-4">
      <p className="font-medium">Mood 7 hari terakhir</p>
      <svg viewBox="0 0 300 90" className="mt-3 w-full overflow-visible" role="img" aria-label={`Grafik mood tujuh hari, hari ini ${name}`}>
        {[15, 35, 55, 75].map((v) => <line key={v} x1="0" x2="300" y1={v} y2={v} stroke="var(--color-line)" />)}
        <polyline fill="none" stroke="var(--pen)" strokeWidth="2.5" strokeLinejoin="round" points={PTS.map((p) => p.join(",")).join(" ")} />
        <motion.line x1={250} y1={50} x2={290} initial={false} animate={{ y2: y }} transition={SPRING} stroke="var(--pen)" strokeWidth="2.5" strokeLinecap="round" />
        {PTS.map(([x, v]) => <circle key={x} cx={x} cy={v} r="4.5" fill="var(--neu-bg)" stroke="var(--pen)" strokeWidth="2" />)}
        <motion.circle cx={290} initial={false} animate={{ cy: y, fill: color }} transition={SPRING} r="7" stroke="var(--pen)" strokeWidth="2.5" />
      </svg>
      <div className="mt-3 flex flex-wrap gap-2">
        {MOODS.map(([m, c], i) => (
          <button key={m} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${i === pick ? "neu-inset-sm text-pen" : "neu-raised-sm hover:text-pen"}`}>
            <span className="size-2 rounded-full" style={{ background: c }} />{m}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={pick} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="mt-3 text-[1.05rem] leading-snug text-ink">
          {reply}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

/** Fireflies over the evening garden: they fade in as night falls, wander, twinkle, and scatter from the
 *  pointer (or a finger), drifting back once it passes. DOM dots moved by transform, one loop, only while the
 *  hero is on screen and dark. */
export function Fireflies({ night, count = 16 }: { night: MotionValue<number>; count?: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const flies = [...el.children] as HTMLElement[];
    const seeds = flies.map((_, i) => ({ bx: 0.06 + Math.random() * 0.88, by: 0.3 + Math.random() * 0.55, ph: i * 1.7, ox: 0, oy: 0, vx: 0, vy: 0 }));
    let mx = -1e4, my = -1e4, raf = 0, vis = false;
    const want = () => vis && night.get() > 0.03;
    const frame = (t: number) => {
      if (!want()) { raf = 0; return; }
      const w = el.clientWidth, h = el.clientHeight;
      seeds.forEach((s, i) => {
        const wx = s.bx * w + Math.sin(t / 1900 + s.ph) * 30, wy = s.by * h + Math.cos(t / 2300 + s.ph * 1.3) * 20;
        const dx = wx + s.ox - mx, dy = wy + s.oy - my, d = Math.hypot(dx, dy);
        if (d < 160 && d > 0.1) { const f = ((160 - d) / 160) * 2.4; s.vx += (dx / d) * f; s.vy += (dy / d) * f; }
        s.vx = (s.vx - s.ox * 0.012) * 0.9; s.vy = (s.vy - s.oy * 0.012) * 0.9; // spring home, with drag
        s.ox += s.vx; s.oy += s.vy;
        flies[i].style.transform = `translate3d(${(wx + s.ox).toFixed(1)}px, ${(wy + s.oy).toFixed(1)}px, 0)`;
        flies[i].style.opacity = (0.45 + 0.55 * Math.abs(Math.sin(t / 900 + s.ph * 2))).toFixed(2);
      });
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && want()) raf = requestAnimationFrame(frame); };
    const onMove = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; };
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; kick(); });
    io.observe(el);
    const off = night.on("change", kick);
    addEventListener("pointermove", onMove, { passive: true });
    return () => { io.disconnect(); off(); removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, [night]);
  return (
    <motion.div ref={box} aria-hidden="true" style={{ opacity: night }} className="pointer-events-none absolute inset-0 z-[4] overflow-hidden">
      {Array.from({ length: count }, (_, i) => <span key={i} className="firefly" />)}
    </motion.div>
  );
}
