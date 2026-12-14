// Notifications are derived from state on the fly; only the "read" ids are stored.
import { dueLabel, sameDay } from "./format.ts";
import type { State } from "./store";
import { weekLoad } from "./workload.ts";

export interface Notif { id: string; title: string; body: string; href: string; tone: "info" | "warn" | "ok" }

export function notifications(s: State, now = new Date()): Notif[] {
  const out: Notif[] = [];
  const open = s.tasks.filter((t) => t.status !== "done");
  for (const t of open) {
    const ms = +new Date(t.deadline) - +now;
    if (ms < 0) out.push({ id: `late-${t.id}`, title: "Task lewat tenggat", body: `${t.title} (${dueLabel(t.deadline, now)})`, href: "/tugas", tone: "warn" });
    else if (ms < 864e5) out.push({ id: `due-${t.id}`, title: "Tenggat kurang dari 24 jam", body: `${t.title}, ${dueLabel(t.deadline, now)}`, href: "/tugas", tone: "info" });
  }
  const load = weekLoad(s.tasks, now);
  if (load.level === "berat") {
    out.push({ id: `heavy-${now.toDateString()}`, title: "Minggu ini padat", body: "Rangkul bisa membantu membagi waktumu.", href: "/curhat?mulai=atur", tone: "warn" });
  }
  for (const b of s.bookings) {
    if (new Date(b.start) > now && +new Date(b.start) - +now < 2 * 864e5) {
      out.push({ id: `bk-${b.id}`, title: "Sesi konsultasi segera", body: `Status: ${b.status === "menunggu" ? "menunggu konfirmasi" : "terkonfirmasi"}.`, href: "/konsultasi", tone: "ok" });
    }
  }
  const auto = s.blocks.filter((b) => b.auto && +new Date(b.start) > +now);
  if (auto.length) {
    out.push({ id: `auto-${auto.map((b) => b.id).join("").slice(0, 64)}`, title: "Jadwal belajar diatur otomatis", body: `${auto.length} blok belajar menunggu di kalender.`, href: "/tugas?view=kalender", tone: "info" });
  }
  return [...checkIns(s, now), ...out];
}

const DAY = 864e5;

/** Check-ins on how the student is doing, read from their own entries. Never a diagnosis. */
export function checkIns(s: Pick<State, "journals" | "sessions" | "lastCrisisAt">, now = new Date()): Notif[] {
  const out: Notif[] = [];
  const since = (iso: string) => +now - +new Date(iso);

  // The day after a crisis message: ask again, and point to people who can help.
  if (s.lastCrisisAt && since(s.lastCrisisAt) >= 12 * 36e5 && since(s.lastCrisisAt) < 3 * DAY) {
    out.push({ id: `aftercare-${s.lastCrisisAt}`, title: "Kami ingin tahu kabarmu", body: "Kemarin terasa sangat berat. Sudah ada yang menemanimu? Bantuan profesional terdekat ada di sini.", href: "/bantuan", tone: "warn" });
  }

  // Three heavy or tired days among the last five entries this week.
  const week = s.journals.filter((j) => since(j.createdAt) < 7 * DAY).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 5);
  if (week.filter((j) => j.mood === "berat" || j.mood === "lelah").length >= 3) {
    out.push({ id: `streak-${week[0].id}`, title: "Beberapa hari ini terasa berat", body: "Bicara dengan psikolog bisa membantu. Jadwalkan sesi atau cari layanan terdekat.", href: "/konsultasi", tone: "warn" });
  }

  const today = now.toDateString();
  if (now.getHours() >= 9 && !s.journals.some((j) => sameDay(j.createdAt, now))) {
    out.push({ id: `checkin-${today}`, title: "Bagaimana kabarmu hari ini?", body: "Pilih mood di dashboard, cukup satu ketukan.", href: "/dashboard", tone: "ok" });
  }

  const last = [...s.journals.map((j) => j.createdAt), ...s.sessions.flatMap((x) => x.messages.filter((m) => m.role === "user").map((m) => m.createdAt))]
    .reduce((a, b) => (b > a ? b : a), "");
  if (last && since(last) > 3 * DAY) {
    out.push({ id: `quiet-${today}`, title: "Sudah beberapa hari tidak mampir", body: "Tidak apa-apa. Kalau mau cerita, Rangkul ada di sini.", href: "/curhat", tone: "info" });
  }
  return out;
}
