"use client";
// GSAP on the landing. The page stays a server component; this finds the marked elements once it loads:
//  [data-ink]           headings written in with their pen strokes as they scroll into view (already on screen:
//                       strokes only, so visible text never disappears and comes back)
//  [data-mark]          a highlighter swipe over a phrase
//  [data-count]         numbers that count up
//  [data-tape]          washi tape slapped on when its screen appears
//  [data-numeral]       the faint chapter numbers drifting with the scroll
//  [data-float]         3D objects floating slower than the page, with a slight sway
//  [data-wipe]          screens opening from a smaller rounded window as they scroll in (a mask reveal)
//  [data-pin]           a section held while its [data-steps] light up one by one (wide screens)
//  [data-zoom]          a picture easing out of a slow zoom
// Everything scroll-linked is scrubbed, so it plays backwards when you scroll up.
// Nothing moves for reduced motion.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";
import { MOVE, writeIn } from "@/components/ink";

gsap.registerPlugin(ScrollTrigger);
const onView = (el: Element, start = "top 92%") => ({ trigger: el, start, once: true });
const all = <T extends Element = HTMLElement>(sel: string) => [...document.querySelectorAll<T & Element>(sel)];

export function LandingInk() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(MOVE, () => {
      const undo = all("[data-ink]").map((el) => {
        const seen = el.getBoundingClientRect().top < innerHeight;
        return writeIn(el, seen ? {} : { scrollTrigger: onView(el) }, !seen);
      });
      all("[data-mark]").forEach((el) =>
        gsap.from(el, { backgroundSize: "0% 100%", duration: 0.8, ease: "power2.inOut", scrollTrigger: onView(el, "top 85%") }));
      const counts = all("[data-count]");
      counts.forEach((el) => {
        const o = { n: 0 }, to = Number(el.dataset.count);
        el.textContent = "0";
        gsap.to(o, { n: to, duration: 1.1, ease: "power2.out", scrollTrigger: onView(el), onUpdate: () => { el.textContent = String(Math.round(o.n)); } });
      });
      all("[data-tape]").forEach((el) =>
        gsap.from(el, { autoAlpha: 0, scale: 1.5, y: -14, duration: 0.5, ease: "back.out(2.2)", delay: el.matches(":nth-of-type(2)") ? 0.12 : 0, scrollTrigger: onView(el, "top 85%") }));
      all("[data-numeral]").forEach((el) =>
        gsap.fromTo(el, { yPercent: 25 }, { yPercent: -25, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }));
      all("[data-float]").forEach((el) =>
        gsap.fromTo(el, { yPercent: 18, rotate: -3 }, { yPercent: -18, rotate: 3, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.8 } }));
      all("[data-wipe]").forEach((el) =>
        gsap.fromTo(el, { clipPath: "inset(9% 7% 9% 7% round 32px)", scale: 0.94 }, { clipPath: "inset(0% 0% 0% 0% round 24px)", scale: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 50%", scrub: 0.6 } }));
      all("[data-zoom]").forEach((el) =>
        gsap.fromTo(el, { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: el.closest("section") ?? el, start: "top bottom", end: "bottom bottom", scrub: 0.8 } }));

      // Pictures and 3D models load late and push the page down: re-measure so no trigger is left out of reach.
      let t = 0;
      const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 150); });
      ro.observe(document.body);
      return () => { ro.disconnect(); clearTimeout(t); undo.forEach((f) => f()); counts.forEach((el) => { el.textContent = el.dataset.count ?? el.textContent; }); };
    });
    // The pinned sequence only where there is room for it: the section holds while its steps light up in turn.
    mm.add(`${MOVE} and (min-width: 1024px)`, () => {
      all("[data-pin]").forEach((section) => {
        const steps = section.querySelectorAll("[data-steps] > li");
        gsap.timeline({ scrollTrigger: { trigger: section, start: "center center", end: "+=110%", pin: true, scrub: 0.6 } })
          .fromTo(steps, { opacity: 0.22, x: -14 }, { opacity: 1, x: 0, stagger: 0.5, duration: 0.6, ease: "power2.out" });
      });
    });
    return () => mm.revert();
  }, []);
  return null;
}
