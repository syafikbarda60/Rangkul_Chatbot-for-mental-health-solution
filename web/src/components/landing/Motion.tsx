"use client";
// Motion (motion.dev) on the landing page: eased in-page scrolling, a reading bar and blocks that rise
// into view once. All of it rests under reduced motion.
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { isLite } from "@/lib/lite";
import type { ModelProps } from "../ModelView";

// WebGL and the video player only exist in the browser.
// In lite mode the 3D view is its still (or nothing), and three.js is never downloaded.
const Still = ({ fallback }: ModelProps) => <>{fallback}</>;
export const ModelView = dynamic(() => (isLite() ? Promise.resolve(Still) : import("../ModelView").then((m) => m.ModelView)), { ssr: false });
export const FlowVideo = dynamic(() => import("./FlowVideo").then((m) => m.FlowVideo), { ssr: false });

/**
 * Smooth scrolling on Motion: the wheel moves a target and a spring carries the page to it, so the page
 * glides and settles instead of stepping. Anchor links ride the same spring. Keyboard, scrollbar drag and
 * touch stay native (the spring re-syncs to them); off under reduced motion and on touch-only devices.
 */
export function SmoothScroll() {
  const reduced = useReducedMotion();
  const y = useSpring(0, { stiffness: 120, damping: 26, mass: 0.9, restDelta: 0.5 });
  useEffect(() => {
    const smooth = !reduced && !isLite() && matchMedia("(pointer: fine)").matches;
    let target = scrollY, driving = false;
    y.jump(scrollY);
    const max = () => document.documentElement.scrollHeight - innerHeight;
    const go = (to: number) => {
      target = Math.max(0, Math.min(max(), to));
      if (!smooth) return scrollTo(0, target);
      driving = true;
      y.set(target);
    };
    const offChange = y.on("change", (v) => driving && scrollTo(0, v));
    const offDone = y.on("animationComplete", () => { driving = false; });
    // A scrollable box under the pointer (a dialog, a list) keeps its own wheel.
    const scrollsItself = (el: Element | null) => {
      for (; el && el !== document.body; el = el.parentElement) {
        const o = getComputedStyle(el).overflowY;
        if ((o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight) return true;
      }
      return false;
    };
    const onWheel = (e: WheelEvent) => {
      if (!smooth || e.ctrlKey || e.defaultPrevented || scrollsItself(e.target as Element)) return;
      e.preventDefault();
      const step = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      go((driving ? target : scrollY) + step);
    };
    // Native scrolling (keys, scrollbar, find-in-page) wins: the spring follows without animating.
    const onScroll = () => { if (!driving) { target = scrollY; y.jump(scrollY); } };
    const onKey = () => { if (driving) { driving = false; y.jump(scrollY); } };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const el = document.querySelector<HTMLElement>(a.getAttribute("href")!);
      if (!el) return;
      e.preventDefault();
      history.pushState(null, "", a.getAttribute("href"));
      go(el.getBoundingClientRect().top + scrollY - 16);
      el.focus({ preventScroll: true });
    };
    addEventListener("wheel", onWheel, { passive: false });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      offChange(); offDone();
      removeEventListener("wheel", onWheel);
      removeEventListener("scroll", onScroll);
      removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [reduced, y]);
  return null;
}

/** Scroll parallax: the block drifts against the page by `by` px, so the two columns of a chapter move apart. */
export function Drift({ children, className, by = 40 }: { children: React.ReactNode; className?: string; by?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [by, -by]);
  return <motion.div ref={ref} style={reduced ? undefined : { y }} className={className}>{children}</motion.div>;
}

const SPRING = { stiffness: 100, damping: 30, restDelta: 0.001 };

/** The page's reading progress as a thin pen-blue bar, spring-smoothed (motion.dev scroll-linked recipe). */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, SPRING);
  return <motion.div aria-hidden="true" style={{ scaleX }} className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-pen" />;
}

/** Scroll-triggered: the block rises into place once, the first time it enters the screen. */
export function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 48, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ type: "spring", stiffness: 70, damping: 18, delay }}
    >
      {children}
    </motion.div>
  );
}

