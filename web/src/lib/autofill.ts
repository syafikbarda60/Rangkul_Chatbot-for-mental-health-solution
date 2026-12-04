// Stand-in for the AI auto-fill (PRD P0): announcement text -> task drafts the user confirms.
// ponytail: regex heuristics for the frontend demo; the backend AI call replaces parseAnnouncement.
import type { Priority } from "./types";

export interface TaskDraft { title: string; courseName: string | null; deadline: string | null; priority: Priority; description: string }

const MONTHS = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
const MONTH_SHORT = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"];
const DAYS = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
const CUTS = /\s*(?:[,(]|\b(?:dikumpul\w*|deadline|paling lambat|maksimal|maks|sebelum|batas|tenggat|pukul|jam|via|melalui|lewat)\b).*$/i;

function findDate(text: string, today: Date): Date | null {
  const t = text.toLowerCase();
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let date: Date | null = null;

  const named = t.match(new RegExp(`(\\d{1,2})\\s+(${[...MONTHS, ...MONTH_SHORT].join("|")})\\w*\\.?(?:\\s+(\\d{4}))?`));
  const numeric = t.match(/(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?/);
  const weekday = t.match(new RegExp(`\\b(${DAYS.join("|")}|jum'at)\\b`));

  if (named) {
    const m = MONTHS.findIndex((n) => n.startsWith(named[2].slice(0, 3)));
    date = new Date(named[3] ? +named[3] : base.getFullYear(), m, +named[1]);
    if (!named[3] && date < base) date.setFullYear(date.getFullYear() + 1);
  } else if (numeric) {
    const y = numeric[3] ? (numeric[3].length === 2 ? 2000 + +numeric[3] : +numeric[3]) : base.getFullYear();
    date = new Date(y, +numeric[2] - 1, +numeric[1]);
    if (!numeric[3] && date < base) date.setFullYear(date.getFullYear() + 1);
  } else if (/\blusa\b/.test(t)) {
    date = new Date(base); date.setDate(base.getDate() + 2);
  } else if (/\bbesok\b/.test(t)) {
    date = new Date(base); date.setDate(base.getDate() + 1);
  } else if (/\bhari ini\b/.test(t)) {
    date = new Date(base);
  } else if (weekday) {
    const target = DAYS.indexOf(weekday[1].replace("'", ""));
    const ahead = (target - base.getDay() + 7) % 7 || 7;
    date = new Date(base); date.setDate(base.getDate() + ahead);
  }
  if (!date || isNaN(date.getTime())) return null;

  const time = t.match(/(?:pukul|jam|pkl\.?)\s*(\d{1,2})(?:[.:](\d{2}))?/);
  if (time) date.setHours(Math.min(+time[1], 23), Math.min(time[2] ? +time[2] : 0, 59));
  else date.setHours(23, 59);
  return date;
}

function findTitle(block: string): string {
  const first = block.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  const afterColon = first.includes(":") ? first.slice(first.indexOf(":") + 1).trim() : first;
  let title = (afterColon || first).replace(CUTS, "").replace(/[.!]+$/, "").trim();
  if (!title) title = first.slice(0, 60);
  title = title.length > 70 ? `${title.slice(0, 67).trimEnd()}...` : title;
  return title.charAt(0).toUpperCase() + title.slice(1);
}

function findCourse(block: string, courses: string[]): string | null {
  const t = block.toLowerCase();
  const known = courses.find((c) => t.includes(c.toLowerCase()));
  if (known) return known;
  const named = block.match(/(?:mata kuliah|matkul|mk)\s*[:.]?\s*([A-Za-z][\w &]{2,40}?)(?=[,.:\n]|$| dikumpul| deadline)/i);
  return named ? named[1].trim() : null;
}

/** One draft per paragraph, so a pasted list of announcements becomes several tasks. */
export function parseAnnouncement(text: string, courses: string[], today = new Date()): TaskDraft[] {
  return text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b.length > 3)
    .map((block) => {
      const deadline = findDate(block, today);
      const soon = deadline ? deadline.getTime() - today.getTime() < 2 * 864e5 : false;
      const priority: Priority = /\b(uts|uas|penting|wajib|segera|ujian)\b/i.test(block) || soon ? "tinggi" : "sedang";
      return {
        title: findTitle(block),
        courseName: findCourse(block, courses),
        deadline: deadline ? deadline.toISOString() : null,
        priority,
        description: block,
      };
    });
}
