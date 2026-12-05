"use client";
import { useRef, useState } from "react";
import type { SlimeMood } from "@/lib/emotion";
import { Logo } from "./Logo";
import { Slime } from "./Slime";

// Masuk, daftar and lupa sandi: one centred composition in the landing's painted garden. Rangkul peeks
// over the top of the paper form, its eyes following your pointer; it listens while you type, shuts its eyes
// while you type a password, peeks with one eye if you show it, and looks sad at an error.
// The tagline is set large on either side, like the hero. Sized by the screen's height, so it never scrolls.
const SKY = {
  dusk: ["/landing/splash/splash-bg.webp", "/landing/splash/splash-bg-mobile.webp"],
  day: ["/landing/hero/sky-day.webp", "/landing/hero/sky-day-mobile.webp"],
} as const;

export function AuthFrame({ title, lead, children, aside, scene = "dusk", mood = "Idle", alert = false, wide = false }: {
  title: string; lead: string; children: React.ReactNode; aside?: React.ReactNode;
  scene?: keyof typeof SKY; mood?: SlimeMood; alert?: boolean; wide?: boolean; // a longer form: wider card, smaller slime
}) {
  const card = useRef<HTMLDivElement>(null);
  const [face, setFace] = useState<"type" | "closed" | "peek" | null>(null);
  // Read after the event settles: the focused element, and whether its password is shown.
  const sync = () => requestAnimationFrame(() => {
    const a = document.activeElement as HTMLElement | null;
    if (!a || !card.current?.contains(a)) return setFace(null);
    const pw = a.matches("[data-password]") ? a : a.matches("[data-peek-toggle]") ? a.previousElementSibling : null;
    if (pw instanceof HTMLInputElement) setFace(pw.type === "text" ? "peek" : "closed");
    else setFace(a instanceof HTMLInputElement ? "type" : null);
  });
  const side = wide ? "2xl:block" : "xl:block";
  const shown: SlimeMood = alert ? "Sad" : face === "closed" || face === "peek" ? "Shy" : face === "type" ? "Listening" : mood;

  return (
    <div className="relative isolate grid min-h-dvh grid-rows-[auto_1fr] overflow-hidden bg-[#151b2b] text-white">
      <picture>
        <source media="(max-width: 767px)" srcSet={SKY[scene][1]} />
        <img src={SKY[scene][0]} alt="" fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover" />
      </picture>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_55%,transparent_25%,rgb(21_27_43/0.6))]" />
      <picture>
        <source media="(max-width: 767px)" srcSet="/landing/hero/front-mobile.webp" />
        <img src="/landing/hero/front.webp" alt="" className={`pointer-events-none absolute inset-0 -z-10 size-full object-cover ${scene === "dusk" ? "brightness-[0.6] saturate-[0.8]" : ""}`} />
      </picture>

      <header className="flex justify-center px-5 pt-4">
        <div className="neu-raised rounded-2xl px-2 py-1.5 text-ink"><Logo /></div>
      </header>

      {/* the tagline, split around the form (wide screens) */}
      <p aria-hidden="true" className={`pointer-events-none absolute left-[5vw] top-1/2 hidden -translate-y-1/2 font-serif text-[clamp(3.5rem,6.2vw,7rem)] leading-[0.92] text-white/90 [text-shadow:0_2px_30px_rgb(21_27_43/0.6)] ${side}`}>
        Tugas<br />tertata,
      </p>
      <p aria-hidden="true" className={`pointer-events-none absolute right-[5vw] top-1/2 hidden -translate-y-1/2 text-right font-serif text-[clamp(3.5rem,6.2vw,7rem)] leading-[0.92] text-white/90 [text-shadow:0_2px_30px_rgb(21_27_43/0.6)] ${side}`}>
        hati<br /><em className="text-stabilo">lega.</em>
      </p>

      <main className={`mx-auto flex w-full flex-col items-center self-center px-5 pb-6 ${wide ? "max-w-[44rem] [--s:clamp(10rem,27vh,17rem)] [@media(max-height:760px)]:[--s:19vh]" : "max-w-[27rem] [--s:clamp(13rem,44vh,27rem)] [@media(max-height:760px)]:[--s:36vh]"}`}>
        {/* Rangkul peeks over the paper: its lower third sits behind the card */}
        <div aria-hidden="true" className="-mb-[calc(var(--s)*0.2)] -mt-[calc(var(--s)*0.12)] size-[var(--s)]">
          <Slime mood={shown} eyes={face === "closed" ? "closed" : face === "peek" ? "peek" : "open"} look={face !== "closed"} tap="" label="" zoom={1.55} lift={0.1} />
        </div>
        <div ref={card} onFocus={sync} onBlur={sync} onClick={sync} className="paper relative w-full rounded-3xl px-6 py-5 text-ink shadow-[0_30px_70px_-24px_rgb(8_12_22/0.75)] sm:px-8 sm:py-6">
          <h1 className="text-[2rem] leading-[1.04] sm:text-[2.3rem]"><em className="font-serif text-[1.22em] font-normal leading-none">{title[0]}</em>{title.slice(1)}</h1>
          <p className="mt-2 font-serif text-lg leading-snug text-ink-soft">{lead}</p>
          <div className="mt-5">{children}</div>
        </div>
        {aside && (
          <div className="mt-4 max-w-sm text-center text-sm [@media(max-height:820px)]:hidden text-white/85 [text-shadow:0_1px_12px_rgb(21_27_43/0.8)] [&_.font-display]:font-serif [&_.font-display]:text-xl [&_.font-display]:font-normal [&_.text-3xl]:text-xl [&_.text-ink-soft]:mt-1 [&_.text-ink-soft]:text-white/70">
            {aside}
          </div>
        )}
      </main>
    </div>
  );
}

/** Where to go after login: the page the guard bounced from, if it is ours. */
export function nextPath() {
  const p = new URLSearchParams(window.location.search).get("lanjut");
  return p && p.startsWith("/") && !p.startsWith("//") ? p : "/dashboard";
}
