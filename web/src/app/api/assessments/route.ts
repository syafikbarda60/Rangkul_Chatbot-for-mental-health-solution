import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { clientId } from "@/lib/server/ids";

export async function GET() {
  try {
    const user = await requireUser();
    const assessments = await db.assessment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 });
    return NextResponse.json({ assessments });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { code?: string; score?: number; level?: string; id?: string } | null;
    if (body?.code !== "PHQ-9" && body?.code !== "GAD-7") {
      return NextResponse.json({ error: "code harus PHQ-9 atau GAD-7." }, { status: 400 });
    }
    const max = body.code === "PHQ-9" ? 27 : 21;
    if (typeof body.score !== "number" || body.score < 0 || body.score > max) {
      return NextResponse.json({ error: `score ${body.code} harus 0-${max}.` }, { status: 400 });
    }
    const level = (body.level ?? "").trim().slice(0, 30);
    if (!level) return NextResponse.json({ error: "level diperlukan." }, { status: 400 });
    const id = clientId(body.id);
    if (id) {
      const existing = await db.assessment.findFirst({ where: { id, userId: user.id } });
      if (existing) return NextResponse.json({ assessment: existing });
    }
    const assessment = await db.assessment.create({
      data: { id, userId: user.id, code: body.code, score: Math.round(body.score), level },
    });
    return NextResponse.json({ assessment }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
