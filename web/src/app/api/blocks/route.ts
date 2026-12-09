import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";

export async function GET() {
  try {
    const user = await requireUser();
    const blocks = await db.scheduleBlock.findMany({ where: { userId: user.id }, orderBy: { startAt: "asc" } });
    return NextResponse.json({ blocks });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as {
      taskId?: string | null; title?: string; start?: string; end?: string; auto?: boolean;
    } | null;
    const title = (body?.title ?? "").trim().slice(0, 120);
    const start = body?.start ? new Date(body.start) : null;
    const end = body?.end ? new Date(body.end) : null;
    if (!title || !start || !end || Number.isNaN(+start) || Number.isNaN(+end) || end <= start) {
      return NextResponse.json({ error: "title/start/end tidak valid." }, { status: 400 });
    }
    let taskId: string | null = null;
    if (body?.taskId) {
      const owned = await db.task.findFirst({ where: { id: body.taskId, userId: user.id } });
      if (!owned) return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
      taskId = owned.id;
    }
    const block = await db.scheduleBlock.create({
      data: { userId: user.id, taskId, title, startAt: start, endAt: end, createdBy: "user", auto: body?.auto === true },
    });
    return NextResponse.json({ block }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
