import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/requireUser";
import { db } from "@/lib/server/db";
import { SESSION_COOKIE } from "@/lib/server/session";

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, campus: user.campus, consentAt: user.consentAt },
    });
  } catch (e) {
    const status = (e as { status?: number }).status ?? 401;
    return NextResponse.json({ error: (e as Error).message }, { status });
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    await db.user.delete({ where: { id: user.id } });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
    return response;
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 500 });
  }
}
