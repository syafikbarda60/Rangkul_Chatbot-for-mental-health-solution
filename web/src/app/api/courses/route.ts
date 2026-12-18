import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { MAX_COURSES, MAX_COURSE_NAME } from "@/lib/server/courses";
import { clientId } from "@/lib/server/ids";

export async function GET() {
  try {
    const user = await requireUser();
    const courses = await db.course.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } });
    return NextResponse.json({ courses });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { name?: string; color?: string; id?: string } | null;
    const name = (body?.name ?? "").trim().replace(/\s+/g, " ").slice(0, MAX_COURSE_NAME);
    if (!name) return NextResponse.json({ error: "Nama mata kuliah diperlukan." }, { status: 400 });
    const id = clientId(body?.id);
    if (id) {
      const existing = await db.course.findFirst({ where: { id, userId: user.id } });
      if (existing) return NextResponse.json({ course: existing });
    }
    const count = await db.course.count({ where: { userId: user.id } });
    if (count >= MAX_COURSES) return NextResponse.json({ error: "Maksimal 30 mata kuliah." }, { status: 409 });
    try {
      const course = await db.course.create({
        data: { id, userId: user.id, name, color: (body?.color ?? "#3346d3").slice(0, 7) },
      });
      return NextResponse.json({ course }, { status: 201 });
    } catch {
      const existing = await db.course.findFirst({ where: { userId: user.id, name } });
      if (existing) return NextResponse.json({ course: existing }, { status: 200 });
      throw new Error("Gagal membuat mata kuliah.");
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
