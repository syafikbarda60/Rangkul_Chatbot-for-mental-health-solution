import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { MAX_COURSE_NAME } from "@/lib/server/courses";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { name?: string; color?: string } | null;
    const patch: { name?: string; color?: string } = {};
    if (body?.name !== undefined) {
      const name = body.name.trim().replace(/\s+/g, " ").slice(0, MAX_COURSE_NAME);
      if (!name) return NextResponse.json({ error: "Nama tidak boleh kosong." }, { status: 400 });
      patch.name = name;
    }
    if (body?.color !== undefined) patch.color = body.color.slice(0, 7);
    const course = await db.course.updateMany({ where: { id, userId: user.id }, data: patch });
    if (course.count === 0) return NextResponse.json({ error: "Mata kuliah tidak ditemukan." }, { status: 404 });
    const updated = await db.course.findFirst({ where: { id, userId: user.id } });
    return NextResponse.json({ course: updated });
  } catch {
    // UNIQUE(userId,name) collision on rename -> return existing.
    return NextResponse.json({ error: "Nama sudah dipakai." }, { status: 409 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    // Tasks fall back to null via onDelete:SetNull — same as profil page today.
    await db.course.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
