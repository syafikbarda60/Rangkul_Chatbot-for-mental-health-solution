import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/requireUser";
import { DEFAULT_TZ } from "@/lib/streak";
import { getStreakStatus } from "@/lib/server/streak-query";

// GET /api/streak?tz=Asia/Jakarta — journaling streak state + Slime suggestion.
// Day boundaries follow tz (invalid values fall back to Asia/Jakarta).
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const tz = new URL(req.url).searchParams.get("tz") || DEFAULT_TZ;
    const { status } = await getStreakStatus(user.id, tz);
    return NextResponse.json({ streak: status, tz });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: (e as { status?: number }).status ?? 401 });
  }
}
