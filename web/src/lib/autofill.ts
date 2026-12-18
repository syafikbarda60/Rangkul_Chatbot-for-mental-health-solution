// Stand-in for the AI auto-fill (PRD P0): announcement text -> task drafts the user confirms.
// ponytail: regex heuristics for the frontend demo; the backend AI call replaces parseAnnouncement.
import type { Priority, TaskDraft } from "./types";
export type { TaskDraft } from "./types";

const MONTHS = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
const MONTH_SHORT = ["jan", "feb", "mar", "apr", "mei", "jun", "jul", "agu", "sep", "okt", "nov", "des"];
const DAYS = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
const CUTS = /\s*(?:[,(]|\b(?:dikumpul\w*|deadline|paling lambat|maksimal|maks|sebelum|batas|tenggat|pukul|jam|via|melalui|lewat)\b).*$/i;
const ADD_VERB = "(?:tambah(?:in|kan)?|catat(?:in|kan)?|masuk(?:in|kan)|buat(?:in|kan)?)";
const TASK_DESTINATION = "(?:(?:ke|di)\\s+(?:(?:bagian|halaman|menu|daftar)\\s+)?(?:tugas|task))";
const ADD_TARGET = "(?:(?:tambah(?:in|kan)?|catat(?:in|kan)?|masuk(?:in|kan))\\s+(?:tugas|task)(?:-?nya)?|" +
  ADD_VERB + "\\s+" + TASK_DESTINATION + "|buat(?:in|kan)?\\s+(?:tugas|task)\\s+baru)";
const ADD_TASK = new RegExp("\\b" + ADD_TARGET + "\\b", "i");
const DIRECT_ADD = new RegExp("^\\s*(?:(?:minta\\s+tolong|tolong|boleh|bisa(?:\\s+bantu)?)\\s+)?" + ADD_TARGET + "\\b", "i");
const CANCEL_ADD = /\b(?:(?:jangan|(?:tidak|nggak|gak)\s+usah|belum)\s+(?:langsung\s+)?(?:tambah\w*|catat\w*|masuk\w*|buat\w*|simpan\w*)|cuma\s+saran)\b/i;
const DEADLINE = /\b(?:deadline|dl|tenggat|batas|dikumpul(?:kan)?)(?:nya)?\s*[:=]?\s*/i;

export const mentionsTaskAddition = (text: string) => ADD_TASK.test(text);
export const requestsTaskAddition = (text: string) => DIRECT_ADD.test(text) && !CANCEL_ADD.test(text);

/** The title in "tambah tugas: X ..." when the AI model is out: up to a comma, or to where the deadline or
 *  the course starts ("hari Kamis", "besok", "jam 10", "deadline", "matkul"). Null for "tugas dong" and the like. */
export function requestedTitle(text: string): string | null {
  const stop = String.raw`deadline|dl|tenggat|mata kuliah|matkul|hari|besok|lusa|nanti|tanggal|tgl|jam|pukul|senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu`;
  const title = text.match(new RegExp(String.raw`\btugas(?:nya)?\s*:?\s+([^,;\n]+?)(?=\s*(?:[,;\n]|\b(?:${stop})(?:nya)?\b)|\s*$)`, "i"))?.[1]?.trim();
  return title && !/^(?:dong|ke|di|baru untuk|untuk|baru)\b/i.test(title) ? title : null;
}

export function statedDeadline(text: string, now = new Date()): string | null {
  const match = DEADLINE.exec(text);
  if (!match) return null;
  const when = text.slice(match.index + match[0].length)
    .split(/[,;\n]|\b(?:matkul(?:nya)?|mata kuliah|mapel(?:nya)?|mata pelajaran|soalnya|karena|durasi|estimasi)\b/i, 1)[0];
  return parseWibDeadline(when, now);
}

function findDate(text: string, today: Date): Date | null {
  const t = text.toLowerCase();
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let date: Date | null = null;
  const iso = t.match(/\b(\d{4})-(\d{2})-(\d{2})(?:t(\d{2}):(\d{2})(?::\d{2})?)?\b/);

  const named = t.match(new RegExp(`(\\d{1,2})\\s+(${[...MONTHS, ...MONTH_SHORT].join("|")})\\w*\\.?(?:\\s+(\\d{4}))?`));
  // "nomor 1-10" or "halaman 3-5" is a range, not the 1st of October
  const numeric = t.match(/(?<!\b(?:nomor|nomer|no|nmr|halaman|hal|hlm|bab|soal|latihan|pasal|ayat)\.?\s*)\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  const weekday = t.match(new RegExp(`\\b(${DAYS.join("|")}|jum'at)\\b`));

  if (iso) {
    date = new Date(+iso[1], +iso[2] - 1, +iso[3]);
    if (date.getMonth() !== +iso[2] - 1 || date.getDate() !== +iso[3]) return null;
  } else if (named) {
    const m = MONTHS.findIndex((n) => n.startsWith(named[2].slice(0, 3)));
    date = new Date(named[3] ? +named[3] : base.getFullYear(), m, +named[1]);
    if (date.getMonth() !== m || date.getDate() !== +named[1]) return null;
    if (!named[3] && date < base) date.setFullYear(date.getFullYear() + 1);
  } else if (numeric) {
    const y = numeric[3] ? (numeric[3].length === 2 ? 2000 + +numeric[3] : +numeric[3]) : base.getFullYear();
    date = new Date(y, +numeric[2] - 1, +numeric[1]);
    if (date.getMonth() !== +numeric[2] - 1 || date.getDate() !== +numeric[1]) return null;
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
  const hour = time?.[1] ?? iso?.[4];
  const minute = time?.[2] ?? iso?.[5] ?? "0";
  if (hour && (+hour > 23 || +minute > 59)) return null;
  if (hour) date.setHours(+hour, +minute);
  else date.setHours(23, 59);
  return date;
}

// Indonesian deadlines default to WIB regardless of the server's time zone.
export function parseWibDeadline(text: string, now = new Date()): string | null {
  const zoned = text.match(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})(?=\s|[,.]|$)/i)?.[0];
  if (zoned) {
    const day = new Date(zoned.slice(0, 10) + "T00:00:00Z");
    return Number.isFinite(+day) && day.toISOString().slice(0, 10) === zoned.slice(0, 10) && Number.isFinite(Date.parse(zoned))
      ? new Date(zoned).toISOString() : null;
  }
  const offset = /\bWITA\b/i.test(text) ? 8 : /\bWIT\b/i.test(text) ? 9 : 7;
  const today = new Date(+now + offset * 3600e3);
  const local = new Date(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const date = findDate(text, local);
  return date ? new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours() - offset, date.getMinutes())).toISOString() : null;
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
  const named = block.match(/\b(?:mata kuliah|mata pelajaran|matkul|mapel|mk)(?:nya)?\s*[:.]?\s*([A-Za-z][\w &-]{0,59}?)(?=[,.:\n]|$| dikumpul| deadline| tenggat)/i);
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
      const priority: Priority = /\b(uts|uas|ulangan|penting|wajib|segera|ujian)\b/i.test(block) || soon ? "tinggi" : "sedang";
      return {
        title: findTitle(block),
        courseName: findCourse(block, courses),
        deadline: deadline ? deadline.toISOString() : null,
        priority,
        description: block,
      };
    });
}
