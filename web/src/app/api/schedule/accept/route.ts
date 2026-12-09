import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as {
      blocks?: { taskId?: string | null; title?: string; start?: string; end?: string }[];
    } | null;
    const list = body?.blocks ?? [];
    if (!list.length) return NextResponse.json({ error: "Tidak ada blok." }, { status: 400 });
    const created = [];
    for (const b of list.slice(0, 10)) {
      const start = b.start ? new Date(b.start) : null;
      const end = b.end ? new Date(b.end) : null;
      const title = (b.title ?? "").trim().slice(0, 120);
      if (!title || !start || !end || Number.isNaN(+start) || Number.isNaN(+end) || end <= start) continue;
      let taskId: string | null = null;
      if (b.taskId) {
        const owned = await db.task.findFirst({ where: { id: b.taskId, userId: user.id } });
        if (owned) taskId = owned.id;
      }
      created.push(await db.scheduleBlock.create({
        data: { userId: user.id, taskId, title, startAt: start, endAt: end, createdBy: "ai" },
      }));
    }
    return NextResponse.json({ blocks: created }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
