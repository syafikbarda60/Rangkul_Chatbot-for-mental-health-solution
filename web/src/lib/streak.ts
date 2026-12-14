// Journaling streak (TikTok-style, gentle edition): consecutive calendar days with >=1 journal.
// Pure functions (no DB) so unit tests stay dependency-free; routes do the queries.
// Gentle by design: states are active | at-risk | ended (never shaming), restore is a
// monthly-capped second chance, and every Slime suggestion stays supportive.
import type { SlimeMood } from "./emotion.ts";

export const STREAK_RESTORE_WINDOW_MS = 48 * 3600e3;
export const STREAK_RESTORES_PER_MONTH = 2;
export const STREAK_MILESTONES = [3, 7, 14, 30, 100];
export const DEFAULT_TZ = "Asia/Jakarta";

export type StreakState = "active" | "at-risk" | "ended" | "none";

export interface StreakStatus {
  state: StreakState;
  /** Days in the running streak (0 when ended/none). */
  count: number;
  /** Most recent journal day (YYYY-MM-DD in tz), null when none. */
  lastJournalDay: string | null;
  /** Last journal timestamp (UTC ISO), null when none. */
  lastJournalAt: string | null;
  todayWritten: boolean;
  /** Count the streak had when it ended (for restore display), 0 otherwise. */
  lastStreak: number;
  /** UTC ISO when the streak ended (start of lastDay+2 in tz), null unless ended. */
  endedAt: string | null;
  /** UTC ISO restore deadline (endedAt + 48h), null unless ended. */
  restoreDeadline: string | null;
  restoresUsedThisMonth: number;
  restoresLeft: number;
  restoreEligible: boolean;
  milestone: boolean;
  slime: { mood: SlimeMood; line: string };
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

function resolveTz(tz: string): string {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TZ;
  }
}

/** Calendar day (YYYY-MM-DD) of an instant in tz. */
export function dayKey(d: Date | string | number, tz = DEFAULT_TZ): string {
  const t = resolveTz(tz);
  return new Intl.DateTimeFormat("en-CA", { timeZone: t, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));
}

function shiftDayKey(key: string, n: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function tzOffsetMs(tz: string, at: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(at).map((p) => [p.type, p.value])
  );
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return asUTC - at.getTime();
}

/** UTC instant of 00:00 wall time on `key` in tz (DST-safe via two passes). */
function startOfDayUtc(key: string, tz: string): Date {
  const midnight = new Date(`${key}T00:00:00Z`).getTime();
  let at = new Date(midnight - tzOffsetMs(tz, new Date(midnight)));
  at = new Date(midnight - tzOffsetMs(tz, at));
  return at;
}

function consecutiveBack(days: Set<string>, fromKey: string): number {
  let n = 0;
  for (let k = fromKey; days.has(k); k = shiftDayKey(k, -1)) n++;
  return n;
}

export function slimeForStreak(count: number, state: StreakState): { mood: SlimeMood; line: string } {
  if (state === "ended") {
    return { mood: "Empathy", line: "Streak kemarin selesai. Nggak apa-apa, yang penting kamu kembali." };
  }
  if (state === "at-risk") {
    return { mood: "Listening", line: "Satu baris hari ini menjaga streak-mu tetap hidup." };
  }
  if (state === "none") {
    return { mood: "Idle", line: "Mulai streak jurnalmu — satu baris hari ini cukup." };
  }
  if (count >= 30) return { mood: "Celebrate", line: `${count} hari menulis tanpa putus. Luar biasa!` };
  if (count >= 7) return { mood: "Dance", line: `${count} hari beruntun! Ayo joget dulu!` };
  if (count >= 3) return { mood: "Excited", line: `${count} hari beruntun! Pertahankan ritmenya.` };
  return { mood: "Happy", line: count <= 1 ? "Satu hari tercatat. Besok lanjut lagi, ya." : `${count} hari beruntun. Kamu mulai menemukan ritme.` };
}

export function restoresUsedInMonth(restoreAts: (Date | string)[], now = new Date(), tz = DEFAULT_TZ): number {
  const month = dayKey(now, tz).slice(0, 7);
  return restoreAts.filter((d) => dayKey(d, tz).slice(0, 7) === month).length;
}

export function buildStreakStatus(args: {
  journalAts: (Date | string)[];
  restoreAts?: (Date | string)[];
  now?: Date;
  tz?: string;
}): StreakStatus {
  const now = args.now ?? new Date();
  const tz = resolveTz(args.tz ?? DEFAULT_TZ);
  const days = new Set(
    args.journalAts.map((d) => dayKey(d, tz)).filter((k) => DAY_KEY.test(k))
  );
  const restoreAts = args.restoreAts ?? [];
  const used = restoresUsedInMonth(restoreAts, now, tz);
  const left = Math.max(0, STREAK_RESTORES_PER_MONTH - used);
  const base = { restoresUsedThisMonth: used, restoresLeft: left };

  if (days.size === 0) {
    return {
      state: "none", count: 0, lastJournalDay: null, lastJournalAt: null,
      todayWritten: false, lastStreak: 0, endedAt: null, restoreDeadline: null,
      restoreEligible: false, milestone: false, slime: slimeForStreak(0, "none"), ...base,
    };
  }

  const sorted = [...days].sort();
  const last = sorted[sorted.length - 1];
  const lastAt = args.journalAts
    .map((d) => new Date(d))
    .filter((d) => !Number.isNaN(+d) && dayKey(d, tz) === last)
    .sort((a, b) => +b - +a)[0] ?? null;

  const today = dayKey(now, tz);
  if (last === today) {
    const count = consecutiveBack(days, today);
    return {
      state: "active", count, lastJournalDay: last, lastJournalAt: lastAt?.toISOString() ?? null,
      todayWritten: true, lastStreak: 0, endedAt: null, restoreDeadline: null,
      restoreEligible: false, milestone: STREAK_MILESTONES.includes(count),
      slime: slimeForStreak(count, "active"), ...base,
    };
  }
  if (last === shiftDayKey(today, -1)) {
    const count = consecutiveBack(days, last);
    return {
      state: "at-risk", count, lastJournalDay: last, lastJournalAt: lastAt?.toISOString() ?? null,
      todayWritten: false, lastStreak: 0, endedAt: null, restoreDeadline: null,
      restoreEligible: false, milestone: false, slime: slimeForStreak(count, "at-risk"), ...base,
    };
  }

  // Ended: quiet on lastDay+1 (fade), silent through lastDay+2 start (end).
  const endedAt = startOfDayUtc(shiftDayKey(last, 2), tz);
  const restoreDeadline = new Date(+endedAt + STREAK_RESTORE_WINDOW_MS);
  const lastStreak = consecutiveBack(days, last);
  const eligible = lastStreak > 0 && +now < +restoreDeadline && left > 0;
  return {
    state: "ended", count: 0, lastJournalDay: last, lastJournalAt: lastAt?.toISOString() ?? null,
    todayWritten: false, lastStreak, endedAt: endedAt.toISOString(), restoreDeadline: restoreDeadline.toISOString(),
    restoreEligible: eligible, milestone: false, slime: slimeForStreak(0, "ended"), ...base,
  };
}
