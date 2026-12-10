import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/server/session";

// App pages need a valid session cookie, checked here before the page loads: the copy of the user kept in
// localStorage outlives the 24h cookie, so it can't be the gate. No session => /masuk, then back to the page.
// /api/* is not matched: every route handler checks the session itself (requireUser).
export function proxy(req: NextRequest) {
  if (verifySession(req.cookies.get(SESSION_COOKIE)?.value ?? "")) return NextResponse.next();
  const to = new URL("/masuk", req.url);
  to.searchParams.set("lanjut", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(to);
}

// One entry per folder in src/app/(app); the matcher has to be a static list.
export const config = {
  matcher: ["/dashboard/:path*", "/tugas/:path*", "/kalender/:path*", "/curhat/:path*", "/jurnal/:path*", "/perasaan/:path*", "/napas/:path*", "/asesmen/:path*", "/konsultasi/:path*", "/ringkasan/:path*", "/notifikasi/:path*", "/profil/:path*"],
};
