import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { encryptText } from "@/lib/server/crypto";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { content?: string; mood?: string } | null;
    const patch: Record<string, unknown> = {};
    if (body?.content !== undefined) {
      const content = body.content.trim().slice(0, 5000);
      if (!content) return NextResponse.json({ error: "Isi tidak boleh kosong." }, { status: 400 });
      patch.contentEnc = encryptText(content);
    }
    if (body?.mood !== undefined) {
      if (!["cerah", "tenang", "biasa", "lelah", "berat"].includes(body.mood)) {
        return NextResponse.json({ error: "Mood tidak valid." }, { status: 400 });
      }
      patch.mood = body.mood;
    }
    const updated = await db.journal.updateMany({ where: { id, userId: user.id }, data: patch });
    if (updated.count === 0) return NextResponse.json({ error: "Jurnal tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db.journal.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
