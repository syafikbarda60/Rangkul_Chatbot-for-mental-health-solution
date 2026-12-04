// Notifications are derived from state on the fly; only the "read" ids are stored.
import { dueLabel, sameDay } from "./format";
import type { State } from "./store";
import { weekLoad } from "./workload";

export interface Notif { id: string; title: string; body: string; href: string; tone: "info" | "warn" | "ok" }

export function notifications(s: State, now = new Date()): Notif[] {
  const out: Notif[] = [];
  const open = s.tasks.filter((t) => t.status !== "done");
  for (const t of open) {
    const ms = +new Date(t.deadline) - +now;
    if (ms < 0) out.push({ id: `late-${t.id}`, title: "Tugas lewat tenggat", body: `${t.title} (${dueLabel(t.deadline, now)})`, href: "/tugas", tone: "warn" });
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
  if (now.getHours() >= 19 && !s.journals.some((j) => sameDay(j.createdAt, now))) {
    out.push({ id: `journal-${now.toDateString()}`, title: "Belum check-in hari ini", body: "Satu kalimat di jurnal sudah cukup.", href: "/jurnal", tone: "ok" });
  }
  return out;
}
