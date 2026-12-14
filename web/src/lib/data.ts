// Static content and demo seed. Dates are relative to "now" so the demo week always looks lived-in.
import type { Booking, ChatSession, Counselor, Course, Hotline, Journal, Mood, ScheduleBlock, Slot, Task, UserStatus } from "./types";

export const MOODS: { key: Mood; label: string; score: number; color: string }[] = [
  { key: "cerah", label: "Cerah", score: 5, color: "#f5e663" },
  { key: "tenang", label: "Tenang", score: 4, color: "#bfe6d3" },
  { key: "biasa", label: "Biasa saja", score: 3, color: "#dfe3ee" },
  { key: "lelah", label: "Lelah", score: 2, color: "#c9cff5" },
  { key: "berat", label: "Berat", score: 1, color: "#f4c3b9" },
];
export const moodOf = (m: Mood) => MOODS.find((x) => x.key === m)!;

// Verified manually (PRD 5.6). The AI may only quote numbers from this list.
/** The app's standing disclaimer, shown on the splash, in curhat, on sign-up and in the footer. */
export const DISCLAIMER = "Rangkul bukan aplikasi tenaga profesional. Rangkul adalah jembatan penghubung ke bantuan profesional.";

export const HOTLINES: Hotline[] = [
  { name: "Layanan SEJIWA (Kemenkes RI)", phone: "119 ext 8", description: "Konseling kesehatan jiwa gratis dari pemerintah." },
  { name: "Panggilan darurat nasional", phone: "112", description: "Untuk keadaan darurat yang mengancam nyawa, 24 jam." },
  { name: "LISA Suicide Prevention Helpline", phone: "+62 811-3855-472", description: "Pendampingan krisis berbahasa Indonesia, 24 jam." },
];

export const PROMPTS = [
  "Apa satu hal yang berjalan baik hari ini?",
  "Task mana yang paling bikin kepikiran, dan kenapa?",
  "Kalau besok boleh ringan, apa yang mau kamu lepas?",
  "Siapa yang membuatmu merasa ditemani minggu ini?",
];
export const todayPrompt = () => PROMPTS[new Date().getDate() % PROMPTS.length];

const at = (dayOffset: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};
let n = 0;
const id = (p: string) => `${p}-seed-${++n}`;

/** Suggestions in the task forms after the user's own subjects, for school and college students alike. */
export const STATUS_LABEL: Record<UserStatus, string> = { pelajar: "Pelajar", mahasiswa: "Mahasiswa", umum: "Umum" };

export const SUBJECT_IDEAS = ["Matematika", "Bahasa Indonesia", "Bahasa Inggris", "IPA", "IPS", "Organisasi", "Ekskul", "Les", "Pekerjaan", "Proyek", "Rumah", "Pribadi"];

export const COURSES: Course[] = [
  { id: "c-basdat", name: "Basis Data", color: "#3346d3" },
  { id: "c-stat", name: "Statistika", color: "#1f6e4c" },
  { id: "c-pemweb", name: "Pemrograman Web", color: "#b0548a" },
  { id: "c-org", name: "Organisasi", color: "#c77a12" },
];

export const COUNSELORS: Counselor[] = [
  { id: "k-1", name: "Rina Kartikasari, M.Psi., Psikolog", type: "psikolog", bio: "Psikolog klinis yang terbiasa mendampingi pelajar, mahasiswa, dan pekerja dengan kecemasan dan beban kerja.", focus: ["Kecemasan", "Burnout", "Skripsi"] },
  { id: "k-2", name: "Bagus Adiwijaya, S.Psi.", type: "konselor", bio: "Konselor. Fokus pada manajemen waktu dan penyesuaian diri di sekolah, kampus, atau tempat kerja baru.", focus: ["Manajemen waktu", "Motivasi"] },
  { id: "k-3", name: "Maya Puspitasari, M.Psi., Psikolog", type: "psikolog", bio: "Mendampingi masalah relasi, keluarga, dan suasana hati yang menurun.", focus: ["Relasi", "Suasana hati"] },
];

export function seedSlots(): Slot[] {
  const slots: Slot[] = [];
  COUNSELORS.forEach((c, ci) => {
    for (let d = 1; d <= 10; d++) {
      const day = new Date(); day.setDate(day.getDate() + d);
      if (day.getDay() === 0) continue;
      [9, 13, 15].forEach((h, hi) => {
        if ((d + ci + hi) % 3 === 0) return; // gaps so slots look like real availability
        slots.push({ id: `s-${c.id}-${d}-${h}`, counselorId: c.id, start: at(d, h + ci % 2), end: at(d, h + 1 + ci % 2) });
      });
    }
  });
  return slots;
}

export function seed() {
  const tasks: Task[] = [
    { id: id("t"), courseId: "c-basdat", title: "ERD sistem perpustakaan", status: "doing", priority: "tinggi", deadline: at(2, 23, 59), source: "ai", createdAt: at(-3, 10), description: "Kumpulkan di LMS dalam bentuk PDF." },
    { id: id("t"), courseId: "c-stat", title: "Laporan praktikum uji-t", status: "todo", priority: "tinggi", deadline: at(2, 21), source: "manual", createdAt: at(-2, 8) },
    { id: id("t"), courseId: "c-pemweb", title: "Landing page responsif", status: "todo", priority: "sedang", deadline: at(2, 23, 59), source: "manual", createdAt: at(-4, 19) },
    { id: id("t"), courseId: "c-org", title: "Proposal dana bakti sosial", status: "todo", priority: "sedang", deadline: at(4, 17), source: "manual", createdAt: at(-1, 20) },
    { id: id("t"), courseId: "c-stat", title: "Kuis bab regresi", status: "todo", priority: "rendah", deadline: at(5, 8), source: "ai", createdAt: at(-1, 9) },
    { id: id("t"), courseId: "c-basdat", title: "Normalisasi tabel 3NF", status: "todo", priority: "sedang", deadline: at(-1, 23, 59), source: "manual", createdAt: at(-6, 9) },
    { id: id("t"), courseId: "c-pemweb", title: "Review kode teman sekelompok", status: "done", priority: "rendah", deadline: at(-2, 12), source: "manual", createdAt: at(-5, 9) },
    { id: id("t"), courseId: "c-org", title: "Notulen rapat divisi", status: "done", priority: "rendah", deadline: at(-1, 20), source: "manual", createdAt: at(-3, 21) },
  ];
  const blocks: ScheduleBlock[] = [
    { id: id("b"), taskId: tasks[0].id, title: "Kerjakan ERD", start: at(1, 19), end: at(1, 21), createdBy: "ai" },
  ];
  const moods: Mood[] = ["tenang", "biasa", "lelah", "biasa", "berat", "lelah"];
  const journals: Journal[] = moods.map((mood, i) => ({
    id: id("j"),
    mood,
    createdAt: at(i - 6, 21, 30),
    content: [
      "Kelas pagi lancar, sempat ngopi sama teman. Hari yang pelan dan enak.",
      "Mulai cicil laporan statistika. Belum banyak, tapi sudah mulai.",
      "Rapat organisasi sampai malam. Capek, tugas belum tersentuh.",
      "Biasa saja. Banyak duduk di perpustakaan.",
      "Sadar deadline minggu depan numpuk di hari yang sama. Panik sebentar.",
      "Tidur kurang. Besok harus lebih rapi bagi waktunya.",
    ][i],
  }));
  const sessions: ChatSession[] = [
    {
      id: id("s"), title: "Rapat organisasi bentrok dengan tugas", status: "closed", startedAt: at(-3, 22), lastMessageAt: at(-3, 22, 20),
      messages: [
        { id: id("m"), role: "user", text: "Aku capek, rapat organisasi terus sampai malam, tugas jadi keteteran.", category: "curhat", createdAt: at(-3, 22) },
        { id: id("m"), role: "assistant", text: "Kedengarannya kamu kehabisan tenaga karena harus membagi diri ke banyak tempat. Wajar kalau capek. Dari semua yang menumpuk, mana yang paling bikin kepikiran malam ini?", category: "curhat", createdAt: at(-3, 22, 1) },
      ],
    },
  ];
  const bookings: Booking[] = [];
  return { tasks, blocks, journals, sessions, bookings, courses: COURSES, slots: seedSlots() };
}
