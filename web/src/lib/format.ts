const id = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", o);
const DAY_SHORT = id({ weekday: "short" });
const DAY_LONG = id({ weekday: "long", day: "numeric", month: "long" });
const DATE = id({ day: "numeric", month: "short" });
const TIME = id({ hour: "2-digit", minute: "2-digit" });

export const fmtDayShort = (d: Date | string) => DAY_SHORT.format(new Date(d));
export const fmtDayLong = (d: Date | string) => DAY_LONG.format(new Date(d));
export const fmtDate = (d: Date | string) => DATE.format(new Date(d));
export const fmtTime = (d: Date | string) => TIME.format(new Date(d)).replace(".", ":");

export const dayKey = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
};
export const sameDay = (a: Date | string, b: Date | string) => dayKey(a) === dayKey(b);
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Days in a row with at least one date, counting back from today (or from yesterday while today is empty). */
export function streakDays(dates: (Date | string)[], now = new Date()) {
  const days = new Set(dates.map(dayKey));
  const d = startOfDay(now);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

/** The journal-writing streak. Only days with written words count: a one-tap mood check-in does not. */
export function writingStreak(journals: { content: string; createdAt: string }[], now = new Date()) {
  const dates = journals.filter((j) => j.content.trim()).map((j) => j.createdAt);
  const days = [...new Set(dates.map((d) => +startOfDay(new Date(d))))].sort((a, b) => a - b);
  let best = 0, run = 0;
  days.forEach((t, i) => { run = i && Math.round((t - days[i - 1]) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); });
  const current = streakDays(dates, now);
  const today = startOfDay(now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - 6 + i);
    return { date, wrote: days.includes(+date) };
  });
  return { current, best, wroteToday: days.includes(+today), week, next: STREAK_MILESTONES.find((m) => m > current) ?? null };
}

/** "hari ini", "besok", "3 hari lagi", "lewat 2 hari" */
export function dueLabel(deadline: string, now = new Date()) {
  const days = Math.round((startOfDay(new Date(deadline)).getTime() - startOfDay(now).getTime()) / 864e5);
  if (days < 0) return `lewat ${-days} hari`;
  if (days === 0) return `hari ini, ${fmtTime(deadline)}`;
  if (days === 1) return `besok, ${fmtTime(deadline)}`;
  return `${days} hari lagi`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 4) return "Masih terjaga";
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

/** Value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
