import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { resolveCourseId } from "@/lib/server/courses";

const STATUS = new Set(["todo", "doing", "done"]);
const PRIORITY = new Set(["rendah", "sedang", "tinggi"]);

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as {
      title?: string; description?: string; status?: string; priority?: string;
      deadline?: string; course?: string; courseId?: string | null;
      targetAt?: string | null; difficulty?: string | null; estimateMinutes?: number | null;
    } | null;
    const patch: Record<string, unknown> = {};
    if (body?.title !== undefined) {
      const title = body.title.trim().slice(0, 120);
      if (!title) return NextResponse.json({ error: "Judul tidak boleh kosong." }, { status: 400 });
      patch.title = title;
    }
    if (body?.description !== undefined) patch.description = body.description.trim().slice(0, 2000) || null;
    if (body?.status !== undefined) {
      if (!STATUS.has(body.status)) return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
      patch.status = body.status;
    }
    if (body?.priority !== undefined) {
      if (!PRIORITY.has(body.priority)) return NextResponse.json({ error: "Prioritas tidak valid." }, { status: 400 });
      patch.priority = body.priority;
    }
    if (body?.deadline !== undefined) {
      const deadline = new Date(body.deadline);
      if (Number.isNaN(+deadline)) return NextResponse.json({ error: "Tenggat tidak valid." }, { status: 400 });
      patch.deadline = deadline;
    }
    if (body?.targetAt !== undefined) {
      const targetAt = body.targetAt ? new Date(body.targetAt) : null;
      if (targetAt && Number.isNaN(+targetAt)) return NextResponse.json({ error: "Target selesai tidak valid." }, { status: 400 });
      patch.targetAt = targetAt;
    }
    if (body?.difficulty !== undefined) patch.difficulty = body.difficulty && ["ringan", "sedang", "berat"].includes(body.difficulty) ? body.difficulty : null;
    if (body?.estimateMinutes !== undefined) {
      patch.estimateMinutes = Number.isInteger(body.estimateMinutes) && body.estimateMinutes! > 0 ? Math.min(body.estimateMinutes!, 6000) : null;
    }
    if (body?.courseId !== undefined) {
      if (body.courseId === null) patch.courseId = null;
      else {
        const owned = await db.course.findFirst({ where: { id: body.courseId, userId: user.id } });
        if (!owned) return NextResponse.json({ error: "Mata kuliah tidak ditemukan." }, { status: 404 });
        patch.courseId = owned.id;
      }
    } else if (body?.course !== undefined) {
      patch.courseId = await resolveCourseId(user.id, body.course);
    }
    const updated = await db.task.updateMany({ where: { id, userId: user.id }, data: patch });
    if (updated.count === 0) return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
    const task = await db.task.findFirst({ where: { id, userId: user.id }, include: { course: true } });
    return NextResponse.json({ task });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    // Schedule blocks for this task fall back via onDelete:SetNull; delete orphans explicitly.
    await db.scheduleBlock.deleteMany({ where: { taskId: id, userId: user.id } });
    await db.task.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
