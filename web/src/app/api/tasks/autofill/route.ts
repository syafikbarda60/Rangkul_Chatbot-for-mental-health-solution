import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { readAnnouncementDrafts } from "@/lib/server/task-extract";
import { isCrisis } from "@/lib/server/crisis";
import { requireUser } from "@/lib/server/requireUser";
import { chatLimited } from "@/lib/server/ratelimit";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json().catch(() => null) as { text?: unknown; courses?: unknown } | null;
    const text = typeof body?.text === "string" ? body.text.trim().slice(0, 4000) : "";
    if (!text) return NextResponse.json({ error: "Masukkan teks pengumuman." }, { status: 400 });
    if (isCrisis(text)) return NextResponse.json({ error: "Teks ini belum bisa diubah menjadi tugas. Buka Curhat atau Bantuan untuk dukungan." }, { status: 422 });
    if (chatLimited(user.id)) return NextResponse.json({ error: "Batas penggunaan sementara tercapai." }, { status: 429 });
    const courses = Array.isArray(body?.courses) ? body.courses.slice(0, 30).filter((c): c is string => typeof c === "string").map((c) => c.slice(0, 60)) : [];
    return NextResponse.json(await readAnnouncementDrafts(text, courses, randomUUID()));
  } catch (e) {
    const status = (e as { status?: number }).status ?? 500;
    return NextResponse.json({ error: status < 500 ? (e as Error).message : "Pengumuman belum bisa dibaca. Coba lagi." }, { status });
  }
}
