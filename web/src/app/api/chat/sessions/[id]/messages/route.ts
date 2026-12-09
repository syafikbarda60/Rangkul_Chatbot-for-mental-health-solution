import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { encryptText, decryptText } from "@/lib/server/crypto";
import { isCrisis, LOCK_MS } from "@/lib/server/crisis";
import { chatLimited } from "@/lib/server/ratelimit";
import { proposeBlocks } from "@/lib/server/schedule";
import { classify, replyAI } from "@/lib/server/ai";

// Stage 5: deterministic crisis/lock first, then classify + SQL context + Kimi.
// No key -> stub fallback keeps contract stable for frontend.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const session = await db.chatSession.findFirst({ where: { id, userId: user.id } });
    if (!session) return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    const rows = await db.chatMessage.findMany({ where: { sessionId: id }, orderBy: { createdAt: "asc" }, take: 100 });
    const messages = rows.map((m) => ({ ...m, content: decryptText(m.contentEnc) }));
    return NextResponse.json({ messages });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (chatLimited(user.id)) {
      return NextResponse.json({ error: "Batas 30 pesan/jam tercapai, istirahat dulu ya." }, { status: 429 });
    }
    const { id } = await params;
    const body = (await req.json().catch(() => null)) as { text?: string } | null;
    const text = (body?.text ?? "").trim().slice(0, 2000);
    if (!text) return NextResponse.json({ error: "Pesan kosong." }, { status: 400 });
    const session = await db.chatSession.findFirst({ where: { id, userId: user.id } });
    if (!session || session.status !== "open") {
      return NextResponse.json({ error: "Sesi tidak aktif." }, { status: 404 });
    }

    // Server-side lock: any crisis in last 30m blocks AI until it passes.
    const locked = await db.crisisLog.findFirst({
      where: { userId: user.id, createdAt: { gt: new Date(Date.now() - LOCK_MS) } },
      orderBy: { createdAt: "desc" },
    });
    if (locked) {
      return NextResponse.json({ error: "Chat dijeda 30 menit setelah pesan krisis. Hubungi hotline.", lockedUntil: new Date(+locked.createdAt + LOCK_MS) }, { status: 423 });
    }

    const crisis = isCrisis(text);
    await db.chatMessage.create({
      data: { sessionId: id, role: "user", contentEnc: encryptText(text), category: crisis ? "krisis" : (classify(text) ?? "curhat") },
    });
    await db.chatSession.update({ where: { id }, data: { lastMessageAt: new Date() } });

    if (crisis) {
      await db.crisisLog.create({ data: { userId: user.id, sessionId: id, messageEnc: encryptText(text) } });
      const reply = "Terima kasih sudah jujur bercerita. Kamu tidak harus menghadapinya sendirian. Hubungi layanan di bawah ini sekarang, atau minta orang terdekat menemanimu.";
      await db.chatMessage.create({ data: { sessionId: id, role: "assistant", contentEnc: encryptText(reply), category: "krisis" } });
      return NextResponse.json({ category: "krisis", reply, card: { type: "crisis" } }, { status: 201 });
    }

    // Stage 5: SQL context for AI (tasks, blocks, courses, recent messages).
    const [tasks, blocks, courses, history] = await Promise.all([
      db.task.findMany({ where: { userId: user.id, status: { not: "done" } }, orderBy: { deadline: "asc" }, take: 20 }),
      db.scheduleBlock.findMany({ where: { userId: user.id }, orderBy: { startAt: "asc" }, take: 50 }),
      db.course.findMany({ where: { userId: user.id }, take: 30 }),
      db.chatMessage.findMany({ where: { sessionId: id }, orderBy: { createdAt: "desc" }, take: 10 }),
    ]);
    const recent = history
      .filter((m) => m.role === "user")
      .map((m) => { try { return decryptText(m.contentEnc); } catch { return ""; } })
      .filter(Boolean)
      .reverse();
    const intent = classify(text);
    const proposed = intent === "atur_tugas"
      ? proposeBlocks(
        tasks.map((t) => ({ id: t.id, title: t.title, status: t.status, deadline: t.deadline })),
        blocks.map((b) => ({ start: b.startAt, end: b.endAt })),
      )
      : [];
    const ai = await replyAI(text, {
      tasks: tasks.map((t) => ({ id: t.id, title: t.title, status: t.status, deadline: t.deadline })),
      blocks: blocks.map((b) => ({ start: b.startAt, end: b.endAt })),
      courses: courses.map((c) => ({ id: c.id, name: c.name })),
      recent,
      proposed: proposed.map((b) => ({ title: b.title, start: b.start })),
    });
    if (intent === "atur_tugas" && proposed.length) {
      await db.chatMessage.create({
        data: { sessionId: id, role: "assistant", contentEnc: encryptText(ai.text), category: "atur_tugas" },
      });
      return NextResponse.json({ category: "atur_tugas", reply: ai.text, card: { type: "schedule", blocks: proposed, accepted: false } }, { status: 201 });
    }
    await db.chatMessage.create({
      data: { sessionId: id, role: "assistant", contentEnc: encryptText(ai.text), category: ai.category },
    });
    return NextResponse.json({ category: ai.category, reply: ai.text }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 400 });
  }
}
