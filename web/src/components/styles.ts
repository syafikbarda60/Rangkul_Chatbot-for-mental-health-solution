// Plain class strings, kept out of "use client" files so server components can import them too.
// Radius hierarchy: page panels 24px, inputs/buttons full pill, chips 8px.
export const btn = {
  primary: "inline-flex items-center justify-center gap-2 rounded-full bg-pen px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pen-deep disabled:opacity-50",
  ghost: "inline-flex items-center justify-center gap-2 rounded-full border border-line bg-sheet px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink/30 disabled:opacity-50",
  quiet: "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-pen-wash hover:text-pen",
  danger: "inline-flex items-center justify-center gap-2 rounded-full bg-redink px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95",
};
export const input =
  "w-full rounded-2xl border border-line bg-sheet px-4 py-2.5 text-[0.95rem] text-ink placeholder:text-ink-soft/70 focus:border-pen focus:outline-none";
export const panel = "rounded-3xl border border-line bg-sheet";
