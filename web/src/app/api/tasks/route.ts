import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { resolveCourseId } from "@/lib/server/courses";
import { clientId, isDuplicate } from "@/lib/server/ids";

const STATUS = new Set(["todo", "doing", "done"]);
const PRIORITY = new Set(["rendah", "sedang", "tinggi"]);
const DIFFICULTY = new Set(["ringan", "sedang", "berat"]);

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const tasks = await db.task.findMany({
      where: { userId: user.id, ...(status && STATUS.has(status) ? { status: status as "todo" | "doing" | "done" } : {}) },
      orderBy: { deadline: "asc" },
      include: { course: true },
    });
    return NextResponse.json({ tasks });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as {
      title?: string; description?: string; status?: string; priority?: string;
      deadline?: string; source?: string; course?: string; courseId?: string | null;
      id?: string; targetAt?: string | null; difficulty?: string | null; estimateMinutes?: number | null;
    } | null;
    const title = (body?.title ?? "").trim().slice(0, 120);
    if (!title) return NextResponse.json({ error: "Judul diperlukan." }, { status: 400 });
    const deadline = body?.deadline ? new Date(body.deadline) : null;
    if (!deadline || Number.isNaN(+deadline)) return NextResponse.json({ error: "Tenggat tidak valid." }, { status: 400 });
    if (body?.status && !STATUS.has(body.status)) return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
    if (body?.priority && !PRIORITY.has(body.priority)) return NextResponse.json({ error: "Prioritas tidak valid." }, { status: 400 });
    const targetAt = body?.targetAt ? new Date(body.targetAt) : null;
    if (targetAt && (Number.isNaN(+targetAt) || targetAt >= deadline)) return NextResponse.json({ error: "Target selesai harus sebelum tenggat." }, { status: 400 });
    const difficulty = body?.difficulty && DIFFICULTY.has(body.difficulty) ? body.difficulty : null;
    const estimateMinutes = Number.isInteger(body?.estimateMinutes) && body!.estimateMinutes! > 0 ? Math.min(body!.estimateMinutes!, 6000) : null;

    // Prefer owned courseId, else resolve name (auto-create) — same as TaskForm.
    let courseId: string | null = null;
    if (body?.courseId !== undefined && body.courseId !== null) {
      const owned = await db.course.findFirst({ where: { id: body.courseId, userId: user.id } });
      if (!owned) return NextResponse.json({ error: "Mata kuliah tidak ditemukan." }, { status: 404 });
      courseId = owned.id;
    } else if (body?.course !== undefined) {
      courseId = await resolveCourseId(user.id, body.course);
    }

    const id = clientId(body?.id);
    if (id) {
      const existing = await db.task.findFirst({ where: { id, userId: user.id }, include: { course: true } });
      if (existing) return NextResponse.json({ task: existing });
    }
    const task = await db.task.create({
      data: {
        id, userId: user.id, courseId, title, targetAt, difficulty, estimateMinutes,
        description: (body?.description ?? "").trim().slice(0, 2000) || null,
        status: (body?.status as "todo" | "doing" | "done" | undefined) ?? "todo",
        priority: (body?.priority as "rendah" | "sedang" | "tinggi" | undefined) ?? "sedang",
        deadline, source: body?.source === "ai" ? "ai" : "manual",
      },
      include: { course: true },
    });
    return NextResponse.json({ task }, { status: 201 });
  } catch (e) {
    if (isDuplicate(e)) return NextResponse.json({ error: "Tugas sudah ada." }, { status: 409 });
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
