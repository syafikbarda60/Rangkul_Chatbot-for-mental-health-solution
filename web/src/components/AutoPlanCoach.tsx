"use client";

import { Slime } from "./Slime";
import type { SlimeMood } from "@/lib/emotion";

export function AutoPlanCoach({ mood, text }: { mood: SlimeMood; text: string }) {
  return (
    <div role="status" className="mb-6 flex items-center gap-3 sm:gap-4">
      <div className="size-20 shrink-0 sm:size-24">
        <Slime mood={mood} greet={false} hold className="size-full" zoom={1.12} lift={0.08} />
      </div>
      <div className="relative min-w-0 max-w-2xl rounded-[1.35rem] bg-background px-4 py-3.5 text-sm leading-relaxed text-ink shadow-[5px_5px_12px_var(--neu-lo),-5px_-5px_12px_var(--neu-hi)] sm:px-5 sm:py-4">
        <span aria-hidden="true" className="absolute -left-2 top-7 size-4 rotate-45 bg-background" />
        <p className="relative">{text}</p>
      </div>
    </div>
  );
}
