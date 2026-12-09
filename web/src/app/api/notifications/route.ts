import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { weekScore } from "@/lib/server/schedule";

// Derived on the fly from DB — same rules as lib/notifications.ts, no push infra.
export async function GET() {
  try {
    const user = await requireUser();
    const now = new Date();
    const [tasks, blocks, journals, crisis] = await Promise.all([
      db.task.findMany({ where: { userId: user.id, status: { not: "done" } } }),
      db.scheduleBlock.findMany({ where: { userId: user.id, startAt: { gt: now } }, take: 20 }),
      db.journal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
      db.crisisLog.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    ]);
    const out: { id: string; title: string; body: string; href: string; tone: string }[] = [];
    for (const t of tasks) {
      const ms = +new Date(t.deadline) - +now;
      if (ms < 0) out.push({ id: `late-${t.id}`, title: "Tugas lewat tenggat", body: t.title, href: "/tugas", tone: "warn" });
      else if (ms < 864e5) out.push({ id: `due-${t.id}`, title: "Tenggat < 24 jam", body: t.title, href: "/tugas", tone: "info" });
    }
    const load = weekScore(tasks.map((t) => ({ id: t.id, title: t.title, status: t.status, deadline: t.deadline })), now);
    if (load.level === "berat") out.push({ id: `heavy-${now.toDateString()}`, title: "Minggu ini padat", body: "Rangkul bisa membantu membagi waktumu.", href: "/curhat?mulai=atur", tone: "warn" });
    if (crisis && +now - +crisis.createdAt >= 12 * 3600e3 && +now - +crisis.createdAt < 3 * 864e5) {
      out.push({ id: `aftercare-${crisis.id}`, title: "Kami ingin tahu kabarmu", body: "Kemarin terasa sangat berat. Bantuan terdekat ada di /bantuan.", href: "/bantuan", tone: "warn" });
    }
    if (journals.filter((j) => j.mood === "berat" || j.mood === "lelah").length >= 3) {
      out.push({ id: `streak-${journals[0].id}`, title: "Beberapa hari ini terasa berat", body: "Bantuan profesional terdekat ada di /bantuan.", href: "/bantuan", tone: "warn" });
    }
    if (blocks.length) out.push({ id: "auto-blocks", title: "Jadwal belajar menunggu", body: `${blocks.length} blok di kalender.`, href: "/kalender", tone: "info" });
    return NextResponse.json({ notifications: out });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}
