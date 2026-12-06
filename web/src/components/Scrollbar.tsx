"use client";
// Rangkul's page scrollbar: a jelly thumb in the slime's colours. Resting it is a slim stone pill; while you
// scroll or hover it turns glossy pen blue, squashes with your speed and wobbles back when you stop.
// Scrolling itself stays native (wheel, keys, touch, find-in-page); the bar only mirrors it, moved by
// transform, so a scroll frame costs one composited layer. Drag the thumb or click the track to jump.
// Mouse and trackpad screens only: on touch screens the system's overlay bar stays.
import { useEffect, useRef } from "react";

const PAD = 8; // gap above and below the track

export function Scrollbar() {
  const bar = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement, b = bar.current!, t = thumb.current!;
    root.dataset.scrollbar = ""; // globals.css hides the native page bar
    let h = 0, raf = 0, idle = 0, last = scrollY, seen = 0;
    const track = () => innerHeight - PAD * 2;
    const max = () => root.scrollHeight - innerHeight;

    const paint = () => {
      raf = 0;
      const m = max(), y = m > 0 ? (scrollY / m) * (track() - h) : 0;
      const speed = Math.min(1, Math.abs(scrollY - last) / 80);
      last = scrollY;
      t.style.transform = `translate3d(0, ${y}px, 0)`;
      t.style.setProperty("--squash", speed.toFixed(2));
    };
    const layout = () => {
      seen = root.scrollHeight;
      b.hidden = max() < 2;
      h = Math.max(44, (track() * innerHeight) / root.scrollHeight);
      t.style.height = `${h}px`;
      paint();
    };
    const onScroll = () => {
      if (root.scrollHeight !== seen) layout(); // the page grew without the body resizing (a late panel, an absolute child)
      b.dataset.on = "";
      clearTimeout(idle);
      idle = window.setTimeout(() => { delete b.dataset.on; t.style.setProperty("--squash", "0"); }, 900);
      if (!raf) raf = requestAnimationFrame(paint);
    };

    // Drag the thumb: the page follows the pointer one-to-one along the track.
    const onThumb = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const y0 = e.clientY, s0 = scrollY, per = max() / Math.max(1, track() - h);
      t.setPointerCapture(e.pointerId); b.dataset.drag = "";
      const move = (ev: PointerEvent) => scrollTo(0, s0 + (ev.clientY - y0) * per);
      const up = () => { delete b.dataset.drag; t.removeEventListener("pointermove", move); t.removeEventListener("pointerup", up); t.removeEventListener("pointercancel", up); };
      t.addEventListener("pointermove", move); t.addEventListener("pointerup", up); t.addEventListener("pointercancel", up);
    };
    // Click the track: glide there, the thumb centred on the click.
    const onTrack = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const at = (e.clientY - PAD - h / 2) / Math.max(1, track() - h);
      scrollTo({ top: Math.max(0, Math.min(1, at)) * max(), behavior: "smooth" });
    };

    const ro = new ResizeObserver(layout);
    ro.observe(document.body);
    addEventListener("resize", layout);
    addEventListener("scroll", onScroll, { passive: true });
    t.addEventListener("pointerdown", onThumb);
    b.addEventListener("pointerdown", onTrack);
    layout();
    return () => {
      delete root.dataset.scrollbar;
      ro.disconnect(); cancelAnimationFrame(raf); clearTimeout(idle);
      removeEventListener("resize", layout); removeEventListener("scroll", onScroll);
      t.removeEventListener("pointerdown", onThumb); b.removeEventListener("pointerdown", onTrack);
    };
  }, []);

  return (
    <div ref={bar} aria-hidden="true" hidden className="rk-bar">
      <div ref={thumb} className="rk-thumb"><i /></div>
    </div>
  );
}
