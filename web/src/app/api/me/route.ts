import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/requireUser";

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
