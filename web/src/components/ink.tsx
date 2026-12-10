"use client";
// GSAP for what motion/react doesn't do well: page titles written in word by word (SplitText), a pen stroke that
// draws itself under them (DrawSVG), and figures that count up. Everything here stays still for reduced motion.
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { SplitText } from "gsap/SplitText";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

gsap.registerPlugin(SplitText, DrawSVGPlugin);
export const MOVE = "(prefers-reduced-motion: no-preference)";

/** Writes `el`'s [data-ink-text] in word by word, then draws its [data-ink-stroke] paths. `vars` can hold a
 *  scrollTrigger (the landing). With `words` false only the strokes draw: text someone can already see is never
 *  hidden and replayed. Returns the undo. Call it only inside a reduced-motion check. */
export function writeIn(el: Element, vars: gsap.TimelineVars = {}, words = true) {
  const text = !words ? null : el.matches("[data-ink-text]") ? el : el.querySelector("[data-ink-text]");
  const split = text ? SplitText.create(text, { type: "words" }) : null;
  const tl = gsap.timeline(vars);
  if (split) tl.from(split.words, { autoAlpha: 0, y: "0.4em", rotate: 2, filter: "blur(3px)", duration: 0.42, ease: "power3.out", stagger: 0.035 });
  const strokes = el.querySelectorAll("[data-ink-stroke]");
  if (strokes.length) tl.from(strokes, { drawSVG: 0, duration: 0.55, ease: "power2.inOut", stagger: 0.12 }, split ? "-=0.25" : 0);
  return () => { tl.kill(); split?.revert(); };
}

const noop = () => () => {};

/** Put on a heading's wrapper to write it in once it mounts. On the page's first load the server's HTML is already
 *  on screen, so only the pen stroke draws; after a click to another page the title is written in as well. */
export function useInk<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  // false while hydrating server HTML, true for a mount on the client (a navigation)
  const [fresh] = useState(useSyncExternalStore(noop, () => true, () => false)); // the first render's answer, kept
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(MOVE, () => writeIn(el, {}, fresh));
    return () => mm.revert();
  }, [fresh]);
  return ref;
}

/** A hand-drawn pen line for under a heading. */
export function PenStroke({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 14" fill="none" aria-hidden="true" className={className}>
      <path data-ink-stroke d="M3 9c38-5 76 3 116-2s92-4 130 0c18 2 32 1 48-3" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** A number that counts up to `value` (from its previous value when it changes). */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add({ move: MOVE }, (ctx) => {
      if (!ctx.conditions?.move) { from.current = value; return void setShown(value); }
      const o = { n: from.current };
      gsap.to(o, { n: value, duration: 0.9, ease: "power2.out", onUpdate: () => setShown(Math.round(o.n)), onComplete: () => { from.current = value; } });
    });
    return () => mm.revert();
  }, [value]);
  return <span className="tabular-nums">{shown}{suffix}</span>;
}
