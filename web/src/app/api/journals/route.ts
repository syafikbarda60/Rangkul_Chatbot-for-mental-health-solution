import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { encryptText, decryptText } from "@/lib/server/crypto";
import { clientId, isDuplicate } from "@/lib/server/ids";

const MOODS = new Set(["cerah", "tenang", "biasa", "lelah", "berat"]);

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.journal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
    const journals = rows.map((j) => ({ ...j, contentEnc: undefined, content: decryptText(j.contentEnc) }));
    return NextResponse.json({ journals });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { content?: string; mood?: string; id?: string } | null;
    // Empty content is a one-tap mood check-in (Dashboard, Perasaan); a written entry has text.
    const content = (body?.content ?? "").trim().slice(0, 5000);
    if (!body?.mood || !MOODS.has(body.mood)) return NextResponse.json({ error: "Mood tidak valid." }, { status: 400 });
    const id = clientId(body.id);
    if (id) {
      const existing = await db.journal.findFirst({ where: { id, userId: user.id } });
      if (existing) return NextResponse.json({ journal: { ...existing, contentEnc: undefined, content: decryptText(existing.contentEnc) } });
    }
    const journal = await db.journal.create({
      data: { id, userId: user.id, contentEnc: encryptText(content), mood: body.mood },
    });
    return NextResponse.json({ journal: { ...journal, contentEnc: undefined, content } }, { status: 201 });
  } catch (e) {
    if (isDuplicate(e)) return NextResponse.json({ error: "Jurnal sudah ada." }, { status: 409 });
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
