// Frontend stand-in for lib/ai/chat.ts (PRD 5.1). Same order: crisis check, classify, context, reply.
// ponytail: canned replies with workload context; replace `respond` with a fetch to the chat route handler.
import { isCrisis } from "./crisis.ts";
import { weekLoad, type WeekLoad } from "./workload.ts";
import { fmtDayLong, fmtDayShort, fmtTime } from "./format.ts";
import type { ChatCard, ChatMessage, Course, ScheduleBlock, Task } from "./types";

export interface Reply { text: string; category: NonNullable<ChatMessage["category"]>; card?: ChatCard }

export const CRISIS_TEXT =
  "Terima kasih sudah jujur bercerita. Yang kamu rasakan sekarang penting, dan kamu tidak harus menghadapinya sendirian. " +
  "Tolong hubungi salah satu layanan di bawah ini sekarang, atau minta orang terdekat menemanimu.";

const OFF_TOPIC = /\b(kode|coding|ngoding|codingan|script|debug|sql|python|javascript|kerjain|kerjakan|buatin|buatkan|tuliskan|esai|essay|makalah|jawab(?:an)? soal|kunci jawaban|diagnos\w*|obat|resep|dosis)\b/i;
const IDENTITY = /\b(kamu siapa|siapa kamu|kamu (?:itu )?(?:psikolog|manusia|robot|ai|bot)|apa itu rangkul)\b/i;
const PLAN = /\b(bagi waktu|bagi(?:in)? waktunya|atur(?:in)? (?:jadwal|waktu)|jadwal(?:in)?|keteteran|numpuk|menumpuk|deadline|pomodoro|time ?block|prioritas)\b/i;
const ADD = /\b(tambah(?:in|kan)? (?:tugas|task)|ada (?:tugas|task) baru|catat(?:in|kan)? (?:tugas|task))\b/i;

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

function loadLine(load: WeekLoad, courses: Course[]) {
  if (!load.busiest || load.busiest.tasks.length === 0) return "";
  const n = load.days.reduce((a, d) => a + d.tasks.length, 0);
  const course = (t: Task) => courses.find((c) => c.id === t.courseId)?.name ?? "tanpa topik";
  const top = load.busiest;
  const late = load.overdue.length ? ` Ada juga ${load.overdue.length} task yang sudah lewat tenggat.` : "";
  return ` Aku lihat ada ${n} task dalam 7 hari ke depan, dan ${fmtDayLong(top.date)} paling padat (${top.tasks.map(course).join(", ")}).${late}`;
}

// Two 90-minute evening slots per day: 19:00 and 20:45.
const SLOTS: [number, number][] = [[19, 0], [20, 45]];
const BLOCK_MS = 90 * 60e3;

/** Evening blocks before each deadline, nearest deadline first. Skips taken slots; a task with no
 *  free slot before its deadline gets no block rather than an odd hour. */
export function proposeBlocks(tasks: Task[], taken: ScheduleBlock[], now = new Date()): Omit<ScheduleBlock, "id">[] {
  const open = tasks.filter((t) => t.status !== "done" && new Date(t.deadline) > now)
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
    .slice(0, 3);
  const overlaps = (s: number, list: { start: string; end: string }[]) =>
    list.some((b) => s < +new Date(b.end) && s + BLOCK_MS > +new Date(b.start));
  const out: Omit<ScheduleBlock, "id">[] = [];
  for (const t of open) {
    const due = +new Date(t.deadline);
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    search: while (+day < due) {
      for (const [h, m] of SLOTS) {
        const s = new Date(day).setHours(h, m, 0, 0);
        if (s < +now + 30 * 60e3 || s + BLOCK_MS > due || overlaps(s, taken) || overlaps(s, out)) continue;
        out.push({ taskId: t.id, title: t.title, start: new Date(s).toISOString(), end: new Date(s + BLOCK_MS).toISOString(), createdBy: "ai" });
        break search;
      }
      day.setDate(day.getDate() + 1);
    }
  }
  return out;
}

/** Penjadwalan otomatis: blocks for open tasks that have nothing ahead of them on the calendar.
 *  A block that passed with its task still open counts as missed, so the task is planned again. */
export function autoBlocks(tasks: Task[], blocks: ScheduleBlock[], now = new Date()): Omit<ScheduleBlock, "id">[] {
  const planned = new Set(blocks.filter((b) => b.taskId && +new Date(b.end) > +now).map((b) => b.taskId));
  return proposeBlocks(tasks.filter((t) => !planned.has(t.id)), blocks, now).map((b) => ({ ...b, auto: true }));
}

export function proactiveGreeting(load: WeekLoad, courses: Course[]): string | null {
  if (load.level !== "berat") return null;
  return `Hai, minggu ini kelihatannya berat.${loadLine(load, courses)} Gimana kabarmu? Kalau mau, aku bisa bantu bagi waktunya supaya tidak menumpuk di satu hari.`;
}

export function respond(text: string, ctx: { tasks: Task[]; blocks: ScheduleBlock[]; courses: Course[] }): Reply {
  if (isCrisis(text)) return { category: "krisis", text: CRISIS_TEXT, card: { type: "crisis" } };

  if (IDENTITY.test(text)) {
    return { category: "di_luar_topik", text: "Aku asisten AI di Rangkul, bukan psikolog. Aku bisa menemanimu bercerita dan membantu mengatur waktu. Kalau kamu butuh pendampingan profesional, buka menu Konsultasi untuk menjadwalkan sesi dengan psikolog atau konselor." };
  }
  if (OFF_TOPIC.test(text) && !PLAN.test(text)) {
    return { category: "di_luar_topik", text: "Yang itu di luar hal yang bisa kubantu. Aku tidak mengerjakan task, menulis kode, atau memberi saran medis. Tapi kalau task itu bikin kamu tertekan, ceritakan saja, atau minta aku bantu membagi waktunya." };
  }
  if (ADD.test(text)) {
    return { category: "tambah_tugas", text: "Siap. Buka menu Task lalu pilih \"Tempel pengumuman\". Tempel teks dari guru, dosen, atasan, atau grup, nanti aku ubah jadi task dan kamu tinggal memeriksanya sebelum disimpan." };
  }

  const load = weekLoad(ctx.tasks);
  if (PLAN.test(text)) {
    const blocks = proposeBlocks(ctx.tasks, ctx.blocks);
    if (blocks.length === 0) return { category: "atur_tugas", text: "Tidak ada task terbuka dengan tenggat ke depan. Pakai waktu luangmu untuk istirahat, itu juga bagian dari rencana." };
    const lines = blocks.map((b) => `${fmtDayShort(b.start)} ${fmtTime(b.start)}: ${b.title}`).join("; ");
    return {
      category: "atur_tugas",
      text: `Coba kita cicil dari tenggat terdekat, 90 menit per sesi dengan jeda tiap 25 menit (pomodoro).${loadLine(load, ctx.courses)} Usulanku: ${lines}. Kalau cocok, terima dan blok ini masuk ke kalendermu.`,
      card: { type: "schedule", blocks, accepted: false },
    };
  }

  const t = text.toLowerCase();
  const context = load.level !== "ringan" ? loadLine(load, ctx.courses) : "";
  let body: string;
  if (/cemas|takut|panik|deg-?degan|khawatir|overthink/.test(t)) {
    body = pick([
      "Rasa cemas itu melelahkan, apalagi kalau datang terus. Coba sebentar napas 4-7-8: tarik 4 hitungan, tahan 7, buang 8. Ulangi tiga kali.",
      "Kalau pikiran lagi lari ke mana-mana, coba grounding 5-4-3-2-1: sebutkan 5 hal yang kamu lihat, 4 yang bisa kamu sentuh, 3 yang kamu dengar, 2 yang kamu cium, 1 yang kamu rasakan.",
    ]);
  } else if (/capek|lelah|cape|burn ?out|kurang tidur|ngantuk/.test(t)) {
    body = pick([
      "Kedengarannya tenagamu sudah terkuras. Istirahat bukan berarti malas, itu cara mengisi ulang supaya besok bisa jalan lagi.",
      "Capek seperti itu wajar kalau beban datang bersamaan. Malam ini, apa satu hal yang bisa kamu lepas dulu?",
    ]);
  } else if (/sedih|nangis|kecewa|sendiri|kesepian|hampa/.test(t)) {
    body = pick([
      "Terima kasih sudah mau cerita. Rasa sedih itu valid, dan kamu tidak perlu buru-buru merasa baik.",
      "Aku di sini menemanimu. Mau cerita apa yang paling berat dari hari ini?",
    ]);
  } else if (/males|malas|nunda|prokrastinasi|mager/.test(t)) {
    body = "Menunda sering muncul karena task-nya terasa terlalu besar. Coba pecah jadi langkah 10 menit pertama saja, misalnya membuka file dan menulis judul.";
  } else if (/skripsi|dosen pembimbing|dospem|revisi/.test(t)) {
    body = "Skripsi memang panjang, dan progres kecil sering terasa tidak berarti padahal tetap maju. Apa satu bagian yang paling bikin kamu tertahan sekarang?";
  } else if (/makasih|terima kasih|thanks/.test(t)) {
    body = "Sama-sama. Aku senang bisa menemanimu. Kapan pun mau cerita lagi, aku ada di sini.";
  } else {
    body = pick([
      "Aku dengar kamu. Boleh ceritakan lebih banyak, apa yang paling terasa sekarang?",
      "Terima kasih sudah berbagi. Bagaimana perasaanmu setelah menuliskannya?",
    ]);
  }
  const offer = context ? `${context} Mau aku bantu bagi waktunya?` : "";
  return { category: "curhat", text: `${body}${offer}` };
}

const HEAVY_WORDS = ["putus asa", "tidak ada harapan", "hancur", "tidak sanggup", "panik", "menyerah", "sangat tertekan"];
const MID_WORDS = ["sedih", "nangis", "menangis", "stres", "stress", "cemas", "khawatir", "takut", "capek", "lelah", "galau", "kecewa", "marah", "kesal", "gelisah", "susah tidur", "hampa", "kesepian", "overthinking", "pusing"];
const LIGHT_WORDS = ["lega", "lebih baik", "senang", "tenang", "makasih", "terima kasih", "oke"];

/** 0-10 reading of how heavy the last five user messages sound. Shown as a gentle meter, never a diagnosis. */
export function stressLevel(messages: ChatMessage[]): number {
  const recent = messages.filter((m) => m.role === "user").slice(-5).map((m) => m.text.toLowerCase());
  if (recent.length === 0) return 0;
  let score = 0;
  for (const t of recent) {
    if (isCrisis(t)) score += 5;
    score += HEAVY_WORDS.filter((w) => t.includes(w)).length * 3;
    score += MID_WORDS.filter((w) => t.includes(w)).length * 1.5;
    score -= LIGHT_WORDS.filter((w) => t.includes(w)).length;
  }
  return Math.max(0, Math.min(10, Math.round((score / Math.max(1, recent.length / 2)) * 10) / 10));
}

export const QUICK_REPLIES = {
  awal: ["Minggu ini berat banget", "Bantu bagi waktu task-ku", "Aku cuma mau cerita", "Aku merasa cemas"],
  lanjut: ["Ceritanya masih panjang", "Ajari teknik napas", "Aku takut gagal", "Apa langkah kecil hari ini?"],
};

export function greetingFor(load: WeekLoad, courses: Course[]): string {
  return proactiveGreeting(load, courses) ?? pick([
    "Hai, aku di sini. Mau cerita apa hari ini?",
    "Halo! Gimana harimu sejauh ini? Cerita saja, pelan-pelan.",
  ]);
}

/** Mock of the session-close summary call (PRD 5.3). */
export function summarize(messages: ChatMessage[]): { title: string; summary: string } {
  const first = messages.find((m) => m.role === "user" && m.category !== "krisis")?.text ?? "Percakapan singkat";
  const title = first.length > 48 ? `${first.slice(0, 45).trimEnd()}...` : first;
  const n = messages.filter((m) => m.role === "user").length;
  return { title: title.charAt(0).toUpperCase() + title.slice(1), summary: `${n} pesan darimu. Topik awal: ${title.toLowerCase()}` };
}
