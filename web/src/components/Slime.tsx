"use client";
// The Rangkul slime: one mascot for the landing page, the dashboard and curhat. `mood` is a clip name
// from lib/emotion; tapping makes it shy. Falls back to a rendered still where WebGL is missing.
import dynamic from "next/dynamic";
import type { SlimeMood } from "@/lib/emotion";
import { isLite } from "@/lib/lite";
import type { ModelProps } from "./ModelView";

// Lite mode never loads three.js: the view is its still.
const Still = ({ fallback }: ModelProps) => <>{fallback}</>;
const ModelView = dynamic(() => (isLite() ? Promise.resolve(Still) : import("./ModelView").then((m) => m.ModelView)), { ssr: false });

export function Slime({ mood = "Idle", greet = true, intro, hold, stage, eyes, look, tap = "Shy", label = "Rangkul, maskot teman curhat", zoom = 1.25, lift = 0.15, className }: {
  mood?: SlimeMood; greet?: boolean; intro?: string; hold?: boolean; stage?: ModelProps["stage"]; eyes?: ModelProps["eyes"]; look?: boolean; tap?: string;
  label?: string; zoom?: number; lift?: number; className?: string;
}) {
  return (
    <ModelView
      src="/models/rangkul-slime.glb"
      label={label}
      mood={mood}
      intro={intro ?? (greet ? "Greet" : undefined)}
      hold={hold}
      stage={stage}
      eyes={eyes}
      look={look}
      tap={tap || undefined}
      tilt={0.12}
      zoom={zoom}
      lift={lift}
      className={className}
      // eslint-disable-next-line @next/next/no-img-element -- a rendered still for browsers without WebGL
      fallback={<img src={`/landing/slime/stills/${mood.toLowerCase().replaceAll("_", "-")}.webp`} alt="" className={stage ? "absolute bottom-[17%] left-1/2 h-[30%] w-auto max-w-none -translate-x-1/2 object-contain" : "size-full object-contain"} />}
    />
  );
}
