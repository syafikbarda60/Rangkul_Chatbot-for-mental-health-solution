import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/requireUser";
import { chatMessage, sealMessage } from "@/lib/server/chat-data";
import { isCrisis, LOCK_MS } from "@/lib/server/crisis";
import { chatLimited } from "@/lib/server/ratelimit";
import { proposeTaskPlan } from "@/lib/server/schedule";
import { classifyAI, readPlannerContext, replyAI } from "@/lib/server/ai";
import { readRequestedTask } from "@/lib/server/task-extract";
import { parseWibDeadline } from "@/lib/autofill";
import { requestedTaskStatus, STATUS_LABEL, taskForStatusChange } from "@/lib/task-status";
import type { ChatCard, TaskStatus } from "@/lib/types";

type Route = { params: Promise<{ id: string }> };
const CRISIS_REPLY = "Terima kasih sudah jujur bercerita. Kamu tidak harus menghadapinya sendirian. Hubungi layanan di bawah ini atau minta orang terdekat menemanimu.";

export async function GET(_: Request, { params }: Route) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const session = await db.chatSession.findFirst({ where: { id, userId: user.id } });
    if (!session) return NextResponse.json({ error: "Sesi tidak ditemukan." }, { status: 404 });
    const rows = await db.chatMessage.findMany({ where: { sessionId: id }, orderBy: { createdAt: "desc" }, take: 100 });
    return NextResponse.json({ messages: rows.reverse().map(chatMessage) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 500 });
  }
}

export async function POST(req: Request, { params }: Route) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => null) as { text?: unknown; context?: unknown } | null;
    const text = typeof body?.text === "string" ? body.text.trim().slice(0, 2000) : "";
    if (!text) return NextResponse.json({ error: "Pesan kosong." }, { status: 400 });
    const session = await db.chatSession.findFirst({ where: { id, userId: user.id, status: "open" } });
    if (!session) return NextResponse.json({ error: "Sesi tidak aktif." }, { status: 404 });
    if (+session.lastMessageAt <= Date.now() - 2 * 3600e3) {
      return NextResponse.json({ error: "Sesi sudah kedaluwarsa. Mulai percakapan baru." }, { status: 409 });
    }

    const locked = await db.crisisLog.findFirst({
      where: { userId: user.id, createdAt: { gt: new Date(Date.now() - LOCK_MS) } },
      orderBy: { createdAt: "desc" },
    });
    if (locked) {
      return NextResponse.json({ error: "Chat dijeda untuk sementara.", lockedUntil: new Date(+locked.createdAt + LOCK_MS) }, { status: 423 });
    }

    let crisis = isCrisis(text);
    if (!crisis && chatLimited(user.id)) {
      return NextResponse.json({ error: "Batas 30 pesan per jam tercapai. Coba lagi nanti." }, { status: 429 });
    }
    let reply = CRISIS_REPLY;
    let category = "krisis";
    let source: "local" | "model" = "local";
    let card: ChatCard | undefined;
    const planning = readPlannerContext(body?.context, user.id);
    if (!crisis && body?.context && !planning) {
      return NextResponse.json({ error: "Konteks tugas tidak cocok dengan akun aktif." }, { status: 400 });
    }
    const requestedStatus = crisis ? null : requestedTaskStatus(text);
    const history = crisis ? [] : await db.chatMessage.findMany({
      where: { sessionId: id, OR: [{ category: null }, { category: { not: "krisis" } }] },
      orderBy: { createdAt: "desc" }, take: 16,
    });
    const records = history.reverse().flatMap((message) => {
      try {
        const record = chatMessage(message);
        return isCrisis(record.text) ? [] : [record];
      } catch { return []; }
    });
    const recent = records.map(({ role, text }) => ({ role, text }));
    const intent = crisis ? { category: "krisis" as const, available: false }
      : requestedStatus ? { category: "ubah_status_tugas" as const, available: false }
      : await classifyAI(text, id, recent);
    crisis = intent.category === "krisis";

    if (!crisis) {
      const [databaseTasks, databaseBlocks] = await Promise.all([
        planning ? [] : db.task.findMany({
          where: { userId: user.id, ...(requestedStatus ? {} : { status: { not: "done" } }) },
          orderBy: { deadline: "asc" }, take: 100,
        }),
        planning ? [] : db.scheduleBlock.findMany({ where: { userId: user.id, endAt: { gt: new Date() } }, orderBy: { startAt: "asc" }, take: 200 }),
      ]);
      const tasks = planning?.tasks ?? databaseTasks;
      const blocks = planning?.blocks ?? databaseBlocks.map((b) => ({ taskId: b.taskId, start: b.startAt, end: b.endAt }));
      const previous = records.at(-1)?.card;
      const isDeadlineAnswer = /^(?:(?:dl|deadline|tenggat)(?:nya)?\s*[:=]?\s*)?(?:besok|lusa|hari ini|tanggal|senin|selasa|rabu|kamis|jumat|sabtu|minggu|\d)/i.test(text);
      const clarified = previous?.type === "task" && !previous.draft.deadline && isDeadlineAnswer ? parseWibDeadline(text) : null;
      if (requestedStatus) {
        const task = taskForStatusChange<(typeof tasks)[number]>(text, tasks, records);
        const label = STATUS_LABEL[requestedStatus];
        category = "ubah_status_tugas";
        if (!task) {
          reply = `Tugas mana yang ingin kamu pindahkan ke **${label}**? Sebutkan judulnya.`;
        } else if (task.status === requestedStatus) {
          reply = `**${task.title}** sudah berstatus **${label}**.`;
        } else {
          reply = planning ? `Pindahkan **${task.title}** ke **${label}**.` : `**${task.title}** dipindahkan ke **${label}**.`;
          card = { type: "task-status", taskId: task.id, from: task.status as TaskStatus, to: requestedStatus };
        }
      } else if (clarified && previous?.type === "task") {
        reply = "Tenggatnya sudah terbaca. Periksa kartu ini lalu tekan Tambahkan ke Tugas untuk menyimpannya.";
        category = "tambah_tugas";
        card = { type: "task", draft: { ...previous.draft, deadline: clarified }, autoAdd: false };
      } else if (intent.category === "tambah_tugas") {
        const task = await readRequestedTask(text, planning?.courses ?? [], id);
        reply = task.reply;
        category = "tambah_tugas";
        source = task.source;
        card = task.card;
      } else {
        const journal = planning?.journal;
        const plan = intent.category === "atur_tugas" ? proposeTaskPlan(tasks, blocks, new Date(), {
          dailyMinutes: planning?.dailyMinutes,
          lighter: journal?.mood === "lelah" || journal?.mood === "berat",
        }) : { blocks: [], targets: [] };
        const ai = await replyAI(text, { tasks, recent, proposed: plan.blocks, targets: plan.targets, journal }, intent, id);
        crisis = ai.text === "KRISIS";
        if (!crisis) {
          reply = ai.text;
          category = ai.category;
          source = ai.source;
          if (plan.blocks.length) {
            card = { type: "schedule", accepted: false, targets: plan.targets,
              blocks: plan.blocks.map((b) => ({ ...b, start: b.start.toISOString(), end: b.end.toISOString() })) };
          }
        }
      }
    }

    const at = new Date();
    if (crisis) card = { type: "crisis" };
    const [sent, received] = await db.$transaction(async (tx) => {
      const updated = await tx.chatSession.updateMany({
        where: { id, userId: user.id, status: "open" },
        data: { lastMessageAt: at, ...(session.title === "Percakapan baru" && { title: "Percakapan Rangkul" }) },
      });
      if (!updated.count) throw Object.assign(new Error("Sesi tidak aktif."), { status: 404 });
      if (card?.type === "task-status" && !planning) {
        const moved = await tx.task.updateMany({
          where: { id: card.taskId, userId: user.id, status: card.from },
          data: { status: card.to },
        });
        if (!moved.count) throw Object.assign(new Error("Status tugas sudah berubah. Coba kirim perintah lagi."), { status: 409 });
      }
      const sent = await tx.chatMessage.create({ data: {
        sessionId: id, role: "user", contentEnc: sealMessage(text), category, createdAt: at,
      } });
      const received = await tx.chatMessage.create({ data: {
        sessionId: id, role: "assistant", contentEnc: sealMessage(reply, card), category, createdAt: new Date(+at + 1),
      } });
      if (crisis) await tx.crisisLog.create({ data: { userId: user.id, sessionId: id, messageEnc: sealMessage(text), createdAt: at } });
      return [sent, received];
    });

    return NextResponse.json({ category, reply, source, card, messages: [chatMessage(sent), chatMessage(received)],
      ...(crisis && { lockedUntil: new Date(+at + LOCK_MS) }) }, { status: 201 });
  } catch (e) {
    const status = (e as { status?: number }).status ?? 500;
    return NextResponse.json({ error: status < 500 ? (e as Error).message : "Pesan belum bisa diproses. Coba lagi." }, { status });
  }
}
