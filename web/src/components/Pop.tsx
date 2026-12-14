"use client";
// Rangkul's own modal, with the slime as the mascot peeking over the card: `cheer` after something is saved,
// `ask` (instead of the browser's confirm) before something that can't be undone. One <PopHost/> in the app shell, one in AuthFrame.
import { useState, useSyncExternalStore } from "react";
import { Dialog as D } from "radix-ui";

type Pop = { title: string; text?: string; face: string; ok: string; cancel?: string; danger?: boolean; word?: string; done?: (yes: boolean) => void };
let current: Pop | null = null;
const subs = new Set<() => void>();
const show = (p: Pop | null) => { current = p; subs.forEach((f) => f()); };

/** A small celebration after a save. `face` is a still in public/landing/slime/stills. */
export const cheer = (title: string, text?: string, face = "celebrate") => show({ title, text, face, ok: "Sip, lanjut" });

/** Resolves true when the user confirms; with `word`, only after typing it (for what can't be undone). */
export const ask = (title: string, text?: string, { ok = "Hapus", face = "worried", danger = true, word = "" } = {}) =>
  new Promise<boolean>((done) => show({ title, text, face, ok, cancel: "Batal", danger, word: word || undefined, done }));

export function PopHost() {
  const p = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => current, () => null);
  const [typed, setTyped] = useState("");
  const close = (yes: boolean) => { p?.done?.(yes); show(null); setTyped(""); };
  const blocked = !!p?.word && typed.trim().toUpperCase() !== p.word;

  return (
    <D.Root open={!!p} onOpenChange={(open) => { if (!open) close(false); }}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-[60] bg-[rgb(27_35_51/0.35)] backdrop-blur-[2px] animate-in fade-in-0" />
        {p && (
          <D.Content className="fixed left-1/2 top-1/2 z-[60] w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-[40%] rounded-[1.75rem] bg-background px-6 pb-6 shadow-[0_24px_60px_rgb(27_35_51/0.28)] pt-[4.75rem] text-center outline-none animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-3 duration-300">
            {/* the mascot sits on the card's top edge, bobbing a little */}
            <span className="absolute left-1/2 top-0 grid size-32 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-background shadow-[0_10px_24px_rgb(27_35_51/0.2)]">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small still of the mascot */}
              <img src={`/landing/slime/stills/${p.face}.webp`} alt="" className="size-28 animate-[pop-bob_2.4s_ease-in-out_infinite] motion-reduce:animate-none" />
            </span>
            <D.Title className="font-display text-xl font-medium leading-snug">
              <span className="bg-[linear-gradient(transparent_58%,var(--color-stabilo-wash)_58%,var(--color-stabilo-wash)_92%,transparent_92%)] box-decoration-clone px-1">{p.title}</span>
            </D.Title>
            <D.Description className={p.text ? "mt-2 text-sm leading-relaxed text-ink-soft" : "sr-only"}>{p.text ?? p.title}</D.Description>
            {p.word && (
              <label className="mt-4 block text-left text-sm">
                Ketik <b className="font-semibold">{p.word}</b> untuk melanjutkan
                <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="off" className="mt-1.5 h-11 w-full rounded-xl neu-inset px-3.5 text-sm outline-none focus-visible:shadow-[inset_4px_4px_9px_var(--neu-lo),inset_-4px_-4px_9px_var(--neu-hi),0_0_0_2px_var(--pen)]" />
              </label>
            )}
            <div className="mt-6 flex gap-3">
              {p.cancel && (
                <button onClick={() => close(false)} className="h-11 flex-1 rounded-2xl neu-raised-sm text-sm font-medium transition active:neu-pressed">{p.cancel}</button>
              )}
              <button
                autoFocus={!p.word}
                disabled={blocked}
                onClick={() => close(true)}
                className={`h-11 flex-1 rounded-2xl text-sm font-medium text-white shadow-[3px_3px_8px_var(--neu-lo),-3px_-3px_8px_var(--neu-hi)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${p.danger ? "bg-redink" : "bg-pen"}`}
              >
                {p.ok}
              </button>
            </div>
          </D.Content>
        )}
      </D.Portal>
    </D.Root>
  );
}
