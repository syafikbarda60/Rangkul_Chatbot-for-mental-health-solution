"use client";
// The landing's interactions: each answers something the visitor does. The fact notes can be picked up
// and moved, tasks tick off with a little burst, the heavy Thursday spreads out when asked, a tapped mood
// moves today's point on the graph, and fireflies scatter from the pointer at night. Transforms only, so
// they stay cheap; all of it rests under reduced motion.
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const C = { basdat: "#3346d3", stat: "#1f6e4c", web: "#b0548a", org: "#c77a12" };
const SPRING = { type: "spring", stiffness: 380, damping: 30 } as const;

/** Mouse and trackpad only: touch keeps its scroll, and a finger has no hover to answer. */
function useFinePointer() {
  const [fine, setFine] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount: the server has no pointer
  useEffect(() => setFine(matchMedia("(pointer: fine)").matches), []);
  return fine;
}

/** The facts on taped notes you can pick up and move around the strip; held, a note straightens and lifts. */
export function FactNotes({ facts, looks }: { facts: { k: string; d: string }[]; looks: string[] }) {
  const box = useRef<HTMLDListElement>(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const drag = fine && !reduced;
  return (
    <>
      <dl ref={box} className="grid grid-cols-2 gap-x-4 gap-y-6 pt-4 lg:grid-cols-4 lg:gap-x-8">
        {facts.map((f, i) => (
          <motion.div
            key={f.k}
            drag={drag}
            dragConstraints={box}
            dragElastic={0.2}
            dragTransition={{ bounceStiffness: 300, bounceDamping: 18 }}
            whileHover={drag ? { y: -4 } : undefined}
            whileDrag={{ scale: 1.06, rotate: 0, zIndex: 20, boxShadow: "6px 24px 40px rgb(110 95 75 / 0.35)" }}
            className={`relative rounded-[3px] px-5 pb-5 pt-6 shadow-[2px_8px_18px_rgb(110_95_75/0.22)] transition-[rotate] duration-300 hover:rotate-0 ${drag ? "cursor-grab active:cursor-grabbing" : ""} ${looks[i]}`}
          >
            <span aria-hidden="true" className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 bg-white/55 shadow-sm" />
            <dt className="font-serif text-[2.2rem] leading-none text-ink">{f.k}</dt>
            <dd className="mt-2 text-sm leading-snug text-ink/75">{f.d}</dd>
          </motion.div>
        ))}
      </dl>
      {drag && <p className="mt-4 text-right font-serif text-sm text-ink-soft">psst, catatannya bisa digeser</p>}
    </>
  );
}
