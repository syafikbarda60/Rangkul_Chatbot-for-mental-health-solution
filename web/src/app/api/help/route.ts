import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";

// Public, like /api/hotlines: someone looking for help may not have an account.
// The whole directory goes to the browser, which sorts it by distance itself, so the student's location
// never reaches the server. ponytail: ~1-2k rows today; a bounding-box query if it grows past ~20k.
export async function GET() {
  const cities = await db.helpCity.findMany({
    orderBy: [{ province: "asc" }, { name: "asc" }],
    include: { services: { orderBy: { name: "asc" }, select: { id: true, name: true, kind: true, address: true, phone: true, mapsUrl: true, lat: true, lng: true } } },
  });
  return NextResponse.json({ cities }, { headers: { "cache-control": "public, max-age=3600" } });
}
