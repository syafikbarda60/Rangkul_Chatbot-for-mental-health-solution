"use client";
// The slime's note while "Atur otomatis" works: one card, slime still on the left, the message on the right.
// A still rather than the 3D model, so it sits neatly in a small box on phones too.
import { Icon } from "./Icon";
import type { SlimeMood } from "@/lib/emotion";

export function AutoPlanCoach({ mood, text, onClose }: { mood: SlimeMood; text: string; onClose?: () => void }) {
  const thinking = mood === "Thinking";
  return (
    <div role="status" className="neu-raised mb-6 flex items-start gap-3 rounded-2xl p-3 sm:items-center sm:gap-4 sm:p-4">
      <div className="neu-inset-sm grid size-16 shrink-0 place-items-center rounded-2xl sm:size-20">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small still per mood */}
        <img
          src={`/landing/slime/stills/${mood.toLowerCase().replaceAll("_", "-")}.webp`}
          alt=""
          className={`size-14 object-contain sm:size-18 ${thinking ? "motion-safe:animate-[pop-bob_1.2s_ease-in-out_infinite]" : ""}`}
        />
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-pen">
          <Icon name="spark" size={14} /> Rangkul · Atur otomatis
          {thinking && (
            <span aria-hidden="true" className="ml-1 flex gap-0.5">
              {[0, 1, 2].map((i) => <span key={i} className="typing-dot size-1 rounded-full bg-pen" style={{ animationDelay: `${i * 0.18}s` }} />)}
            </span>
          )}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-ink">{text}</p>
      </div>
      {onClose && !thinking && (
        <button type="button" onClick={onClose} aria-label="Tutup pesan" className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition hover:neu-raised-sm hover:text-ink">
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  );
}
