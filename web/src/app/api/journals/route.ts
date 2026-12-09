import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { encryptText, decryptText } from "@/lib/server/crypto";

const MOODS = new Set(["cerah", "tenang", "biasa", "lelah", "berat"]);

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.journal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
    const journals = rows.map((j) => ({ ...j, content: decryptText(j.contentEnc) }));
    return NextResponse.json({ journals });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { content?: string; mood?: string } | null;
    const content = (body?.content ?? "").trim().slice(0, 5000);
    if (!content) return NextResponse.json({ error: "Isi jurnal diperlukan." }, { status: 400 });
    if (!body?.mood || !MOODS.has(body.mood)) return NextResponse.json({ error: "Mood tidak valid." }, { status: 400 });
    const journal = await db.journal.create({
      data: { userId: user.id, contentEnc: encryptText(content), mood: body.mood },
    });
    return NextResponse.json({ journal: { ...journal, content } }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
