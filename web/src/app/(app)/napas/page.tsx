"use client";
// Latihan napas: Rangkul breathes with you. Guided, the slime swells on the in-breath, holds, and
// settles on the out-breath, inside a ring that fills with each step; "Ikuti napasmu" turns it round:
// hold the slime while you breathe in, let go to breathe out, and it follows you.
// Plain CSS transitions carry the motion (duration = the step's length), so nothing renders per frame.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { PageHeader, panel } from "@/components/kit";
import { Slime } from "@/components/Slime";
import { Button, buttonVariants } from "@/components/ui/button";
import { useReducedMotion } from "motion/react";

type Step = "in" | "hold" | "out";
const PATTERNS = {
  kotak: { name: "Napas kotak", rhythm: "4 · 4 · 4 · 4", when: "Menenangkan diri sebelum presentasi atau ujian.", steps: [["in", 4], ["hold", 4], ["out", 4], ["hold", 4]] },
  n478: { name: "Napas 4-7-8", rhythm: "4 · 7 · 8", when: "Merilekskan badan sebelum tidur.", steps: [["in", 4], ["hold", 7], ["out", 8]] },
  tenang: { name: "Napas tenang", rhythm: "4 · 6", when: "Napas keluar lebih panjang, untuk saat cemas datang.", steps: [["in", 4], ["out", 6]] },
} satisfies Record<string, { name: string; rhythm: string; when: string; steps: [Step, number][] }>;
type PatternId = keyof typeof PATTERNS;

const SAY: Record<Step, string> = { in: "Tarik napas", hold: "Tahan", out: "Hembuskan" };
const BIG = 1.22, SMALL = 0.84;
const R = 46, C = 2 * Math.PI * R; // the ring, in a 100x100 viewBox

export default function BreathingPage() {
  const reduced = useReducedMotion();
  const [pid, setPid] = useState<PatternId>("kotak");
  const [rounds, setRounds] = useState(4);
  const [mode, setMode] = useState<"guide" | "follow">("guide");
  const [run, setRun] = useState<{ round: number; i: number; at: number } | null>(null);
  const [done, setDone] = useState(0); // finished rounds of the last session, for the closing note
  const [now, setNow] = useState(0);
  const [held, setHeld] = useState<number | null>(null); // follow mode: when the press began
  const [breaths, setBreaths] = useState(0);
  const steps = PATTERNS[pid].steps as [Step, number][];

  // Guided: advance step by step; one timer per step, and a 4 Hz tick for the countdown.
  useEffect(() => {
    if (!run) return;
    const [, secs] = steps[run.i];
    const next = setTimeout(() => {
      const i = (run.i + 1) % steps.length;
      const round = i === 0 ? run.round + 1 : run.round;
      if (round > rounds) { setRun(null); setDone(rounds); return; }
      navigator.vibrate?.(25);
      setRun({ round, i, at: Date.now() });
    }, secs * 1000);
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => { clearTimeout(next); clearInterval(tick); };
  }, [run, steps, rounds]);

  const start = () => { setDone(0); setNow(Date.now()); setRun({ round: 1, i: 0, at: Date.now() }); };
  const stop = () => setRun(null);
  const pick = (p: PatternId) => { setRun(null); setPid(p); };

  // Follow: pressing is breathing in, letting go is breathing out.
  useEffect(() => {
    if (held === null) return;
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [held]);
  const press = () => { if (mode === "follow") { setNow(Date.now()); setHeld(Date.now()); } };
  const release = () => { if (mode === "follow" && held !== null) { setHeld(null); setBreaths((b) => b + 1); } };

  // What the stage shows right now.
  const step: Step | null = mode === "guide" ? (run ? steps[run.i][0] : null) : held !== null ? "in" : breaths ? "out" : null;
  const secs = mode === "guide" && run ? steps[run.i][1] : 6; // follow mode: the ring fills over a calm 6 s in-breath
  const prev = mode === "guide" && run ? steps[(run.i + steps.length - 1) % steps.length][0] : null;
  const big = step === "in" || (step === "hold" && prev === "in");
  const scale = step ? (big ? BIG : SMALL) : 1;
  const left = mode === "guide" && run ? Math.max(1, Math.ceil(secs - (now - run.at) / 1000)) : held !== null ? Math.floor((now - held) / 1000) : null;
  // The ring empties at each step's start and fills over its length (a key restarts the transition).
  const ringKey = mode === "guide" ? `${run?.round}-${run?.i}` : `${held}`;
  const filling = (mode === "guide" && !!run) || held !== null;

  const label = mode === "guide"
    ? run ? SAY[steps[run.i][0]] : done ? "Selesai. Kerja bagus." : "Siap bernapas bersama?"
    : held !== null ? "Tarik napas..." : breaths ? "Hembuskan pelan..." : "Tekan dan tahan Rangkul";

  return (
    <>
      <PageHeader title="Latihan napas" lead="Bernapas bersama Rangkul. Beberapa putaran saja sudah cukup untuk menurunkan rasa cemas." />

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        {/* the stage: the splash's blue hour, Rangkul in a ring that breathes with you */}
        <section aria-label="Latihan" className="relative isolate flex min-h-[30rem] flex-col items-center justify-between overflow-hidden rounded-3xl bg-[#151b2b] p-6 text-white sm:min-h-[34rem] lg:h-[calc(100dvh-15rem)] lg:min-h-[28rem]">
          {/* eslint-disable-next-line @next/next/no-img-element -- painted backdrop */}
          <img src="/landing/splash/splash-bg.webp" alt="" className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#151b2b]/55 via-[#151b2b]/10 to-[#151b2b]/70" />

          <p className="text-sm font-medium text-white/80">
            {mode === "guide"
              ? run ? `Putaran ${run.round} dari ${rounds} · ${PATTERNS[pid].name}` : `${PATTERNS[pid].name} · ${PATTERNS[pid].rhythm}`
              : `Ikuti napasmu · ${breaths} napas`}
          </p>

          <div
            className={`relative grid aspect-square w-[min(72vw,22rem)] place-items-center lg:w-[min(46vh,24rem)] ${mode === "follow" ? "cursor-pointer touch-none select-none" : ""}`}
            onPointerDown={press} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
            role={mode === "follow" ? "button" : undefined}
            aria-label={mode === "follow" ? "Tekan dan tahan saat menarik napas, lepaskan saat menghembuskan" : undefined}
            tabIndex={mode === "follow" ? 0 : undefined}
            onKeyDown={(e) => { if (e.key === " " && !e.repeat) { e.preventDefault(); press(); } }}
            onKeyUp={(e) => { if (e.key === " ") release(); }}
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r={R} fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="1.6" />
              <circle
                key={ringKey} cx="50" cy="50" r={R} fill="none" stroke={step === "hold" ? "var(--stabilo)" : "var(--mint)"} strokeWidth="2.4" strokeLinecap="round"
                strokeDasharray={C}
                className={filling && !reduced ? "breath-ring" : ""}
                style={{ strokeDashoffset: filling ? (reduced ? 0 : undefined) : C, animationDuration: `${secs}s` }}
              />
            </svg>
            {/* the glow swells with the breath, behind the slime */}
            <div className="absolute inset-[18%] rounded-full bg-mint/25 blur-2xl transition-transform ease-in-out" style={{ transform: `scale(${scale})`, transitionDuration: reduced ? "0s" : `${secs}s` }} />
            <div className="relative size-[78%] transition-transform ease-in-out" style={{ transform: `scale(${scale})`, transitionDuration: reduced ? "0s" : `${secs}s` }}>
              <Slime mood={done && !run ? "Happy" : step ? "Idle" : "Calm_Breathing"} greet={false} tap="" label="Rangkul bernapas bersamamu" zoom={1.25} lift={0.05} />
            </div>
          </div>

          <div className="text-center" aria-live="polite">
            <p className="font-display text-[2.4rem] font-semibold leading-none sm:text-5xl">{label}</p>
            <p className="mt-2 h-6 text-lg tabular-nums text-white/75">{left !== null ? (mode === "guide" ? left : `${left} detik`) : ""}</p>
            {mode === "guide" && <Button onClick={run ? stop : start} className="mt-3 xl:hidden">{run ? "Berhenti" : done ? "Ulangi" : "Mulai"}</Button>}
          </div>
        </section>

        <aside className="space-y-4">
          <div className={`${panel} p-4`}>
            <div className="neu-inset-sm grid grid-cols-2 gap-1 rounded-full p-1 text-sm font-medium" role="radiogroup" aria-label="Cara latihan">
              {([["guide", "Dipandu"], ["follow", "Ikuti napasmu"]] as const).map(([m, l]) => (
                <button key={m} role="radio" aria-checked={mode === m} onClick={() => { setRun(null); setHeld(null); setBreaths(0); setMode(m); }}
                  className={`rounded-full px-3 py-1.5 transition-shadow ${mode === m ? "neu-raised-sm text-pen" : "text-ink-soft"}`}>{l}</button>
              ))}
            </div>

            {mode === "guide" ? (
              <>
                <p className="mt-4 text-sm font-medium">Pola napas</p>
                <div className="mt-2 space-y-2" role="radiogroup" aria-label="Pola napas">
                  {(Object.keys(PATTERNS) as PatternId[]).map((p) => (
                    <button key={p} role="radio" aria-checked={pid === p} onClick={() => pick(p)}
                      className={`w-full rounded-2xl px-3.5 py-2.5 text-left transition-shadow ${pid === p ? "neu-inset-sm" : "neu-raised-sm hover:-translate-y-px"}`}>
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`text-sm font-medium ${pid === p ? "text-pen" : ""}`}>{PATTERNS[p].name}</span>
                        <span className="text-sm text-ink-soft">{PATTERNS[p].rhythm}</span>
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-ink-soft">{PATTERNS[p].when}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-sm font-medium">Putaran</p>
                <div className="mt-2 flex gap-2">
                  {[3, 4, 6, 10].map((n) => (
                    <button key={n} onClick={() => { setRun(null); setRounds(n); }} aria-pressed={rounds === n}
                      className={`h-9 flex-1 rounded-xl text-sm font-medium tabular-nums ${rounds === n ? "neu-inset-sm text-pen" : "neu-raised-sm"}`}>{n}</button>
                  ))}
                </div>
                <Button onClick={run ? stop : start} className="mt-4 w-full" size="lg">
                  {run ? "Berhenti" : done ? "Ulangi" : "Mulai"}
                </Button>
              </>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-ink-soft">
                Tekan dan tahan Rangkul saat kamu menarik napas, lepaskan saat menghembuskan. Di keyboard, tahan spasi.
                Coba buat napas keluar sedikit lebih panjang dari napas masuk.
              </p>
            )}
          </div>

          <div className={`${panel} p-4`}>
            {done ? (
              <>
                <p className="font-display text-xl font-semibold leading-snug">{done} putaran selesai. Bagaimana rasanya sekarang?</p>
                <Link href="/jurnal" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-3`}><Icon name="journal" size={16} /> Catat di jurnal</Link>
              </>
            ) : (
              <p className="text-sm leading-relaxed text-ink-soft">Kalau terasa pusing, kembali bernapas biasa. Latihan ini membantu menenangkan, bukan pengganti bantuan profesional.</p>
            )}
            <Link href="/bantuan" className="mt-3 block text-sm font-medium text-redink underline">Butuh bantuan sekarang?</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
