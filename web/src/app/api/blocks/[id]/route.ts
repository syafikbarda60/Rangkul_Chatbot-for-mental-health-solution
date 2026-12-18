import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { title?: string; start?: string; end?: string; taskId?: string | null } | null;
    const patch: { title?: string; startAt?: Date; endAt?: Date; taskId?: string | null } = {};
    if (body?.title !== undefined) {
      const title = body.title.trim().slice(0, 120);
      if (!title) return NextResponse.json({ error: "Judul tidak boleh kosong." }, { status: 400 });
      patch.title = title;
    }
    if (body?.start !== undefined) patch.startAt = new Date(body.start);
    if (body?.end !== undefined) patch.endAt = new Date(body.end);
    if ([patch.startAt, patch.endAt].some((d) => d && Number.isNaN(+d))) return NextResponse.json({ error: "Waktu tidak valid." }, { status: 400 });
    if (body?.taskId !== undefined) {
      if (body.taskId && !(await db.task.findFirst({ where: { id: body.taskId, userId: user.id } }))) {
        return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
      }
      patch.taskId = body.taskId || null;
    }
    const current = await db.scheduleBlock.findFirst({ where: { id, userId: user.id } });
    if (!current) return NextResponse.json({ error: "Blok tidak ditemukan." }, { status: 404 });
    if ((patch.endAt ?? current.endAt) <= (patch.startAt ?? current.startAt)) return NextResponse.json({ error: "Waktu selesai harus setelah mulai." }, { status: 400 });
    const block = await db.scheduleBlock.update({ where: { id }, data: patch });
    return NextResponse.json({ block });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db.scheduleBlock.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
