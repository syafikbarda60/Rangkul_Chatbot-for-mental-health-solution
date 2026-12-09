import { MOODS, moodOf } from "@/lib/data";
import { fmtDayShort, sameDay } from "@/lib/format";
import type { Journal } from "@/lib/types";

/** Mood over the last N days: latest entry per day, 5 (cerah) at top to 1 (berat) at bottom. */
/** `width` is the drawing width: a narrower one keeps the labels readable in a small card. */
export function MoodChart({ journals, days = 7, end = new Date(), width = 560 }: { journals: Journal[]; days?: number; end?: Date; width?: number }) {
  const W = width, H = 180, PAD = { l: 78, r: 16, t: 14, b: 30 };
  const cols = Array.from({ length: days }, (_, i) => {
    const d = new Date(end);
    d.setDate(d.getDate() - (days - 1 - i));
    const entry = journals.filter((j) => sameDay(j.createdAt, d)).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0];
    return { d, mood: entry?.mood };
  });
  const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / (days - 1);
  const y = (score: number) => PAD.t + ((5 - score) * (H - PAD.t - PAD.b)) / 4;
  const pts = cols.map((c, i) => (c.mood ? `${x(i)},${y(moodOf(c.mood).score)}` : null));
  const segments = pts.reduce<string[][]>((acc, p) => {
    if (p) (acc.at(-1) ?? acc[acc.push([]) - 1]).push(p);
    else if (acc.at(-1)?.length) acc.push([]);
    return acc;
  }, [[]]).filter((s) => s.length > 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={cols.map((c) => `${fmtDayShort(c.d)}: ${c.mood ? moodOf(c.mood).label : "tidak ada catatan"}`).join(", ")}>
      {MOODS.map((m) => (
        <g key={m.key}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(m.score)} y2={y(m.score)} stroke="var(--color-line)" />
          <text x={PAD.l - 10} y={y(m.score) + 4} textAnchor="end" fontSize="12" fill="var(--color-ink-soft)">{m.label}</text>
        </g>
      ))}
      {segments.map((s, i) => <polyline key={i} points={s.join(" ")} fill="none" stroke="var(--color-pen)" strokeWidth="2.5" strokeLinejoin="round" />)}
      {cols.map((c, i) => (
        <g key={i}>
          {c.mood && <circle cx={x(i)} cy={y(moodOf(c.mood).score)} r="7" fill={moodOf(c.mood).color} stroke="var(--color-ink)" strokeWidth="1.5" />}
          <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fontWeight={sameDay(c.d, new Date()) ? 700 : 400} fill="var(--color-ink-soft)">{fmtDayShort(c.d)}</text>
        </g>
      ))}
    </svg>
  );
}
