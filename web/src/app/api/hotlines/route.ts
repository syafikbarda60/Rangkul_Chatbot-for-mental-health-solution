import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";

// Public: crisis card + /bantuan need this without login (PRD 5.6).
export async function GET() {
  const hotlines = await db.hotline.findMany({ where: { isVerified: true }, orderBy: { name: "asc" } });
  return NextResponse.json({ hotlines });
}
