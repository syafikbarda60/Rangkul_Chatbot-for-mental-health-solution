"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { notifications } from "@/lib/notifications";
import { useRangkul } from "@/lib/store";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./Logo";

export const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/tugas", label: "Tugas", icon: "tasks" },
  { href: "/kalender", label: "Kalender", icon: "calendar" },
  { href: "/curhat", label: "Curhat", icon: "chat" },
  { href: "/jurnal", label: "Jurnal", icon: "journal" },
  { href: "/konsultasi", label: "Konsultasi", icon: "consult" },
];
// Carried over from the earlier app; secondary to the six PRD destinations.
const MORE: { href: string; label: string; icon: IconName }[] = [
  { href: "/asesmen", label: "Asesmen", icon: "check" },
  { href: "/ringkasan", label: "Ringkasan mingguan", icon: "spark" },
  { href: "/notifikasi", label: "Notifikasi", icon: "clock" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const store = useRangkul();
  const { user, ready } = store;
  const [menuOpen, setMenuOpen] = useState(false);
  const read = new Set(store.readNotifs);
  const unread = ready ? notifications(store).filter((n) => !read.has(n.id)).length : 0;

  // ponytail: client-side guard for the mock; real isolation is the session check in every route handler.
  useEffect(() => {
    if (ready && !user) router.replace(`/masuk?lanjut=${encodeURIComponent(path)}`);
  }, [ready, user, path, router]);

  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  const initials = (user?.name ?? "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-pen focus:px-4 focus:py-2 focus:text-white">
        Lewati ke konten
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-sheet px-4 py-6 lg:flex">
        <div className="px-2"><Logo href="/dashboard" /></div>
        <nav aria-label="Navigasi utama" className="mt-8 flex flex-col gap-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 font-semibold transition-colors ${
                active(n.href) ? "bg-pen-wash text-pen" : "text-ink-soft hover:bg-paper hover:text-ink"
              }`}
            >
              <Icon name={n.icon} /> {n.label}
            </Link>
          ))}
        </nav>
        <p className="mb-1 mt-6 px-3 text-xs font-semibold text-ink-soft">Lainnya</p>
        <nav aria-label="Navigasi tambahan" className="flex flex-col gap-1">
          {MORE.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-semibold transition-colors ${
                active(n.href) ? "bg-pen-wash text-pen" : "text-ink-soft hover:bg-paper hover:text-ink"
              }`}
            >
              <Icon name={n.icon} size={18} /> {n.label}
              {n.href === "/notifikasi" && unread > 0 && <span className="ml-auto rounded-full bg-redink px-2 text-xs font-bold text-white">{unread}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <Link href="/bantuan" className="flex items-center gap-3 rounded-2xl bg-redink-wash px-3 py-3 text-sm font-semibold text-redink hover:ring-2 hover:ring-redink/25">
            <Icon name="phone" /> Butuh bantuan sekarang
          </Link>
          <Link href="/profil" className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${active("/profil") ? "bg-pen-wash" : "hover:bg-paper"}`}>
            <span className="grid size-9 place-items-center rounded-full bg-ink text-sm font-bold text-white">{initials}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user?.name ?? "Memuat..."}</span>
              <span className="block truncate text-xs text-ink-soft">Profil dan privasi</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-sheet/95 px-4 py-3 backdrop-blur lg:hidden">
        <Logo href="/dashboard" />
        <div className="relative flex items-center gap-2">
          <button onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} className="relative grid size-9 place-items-center rounded-full border border-line" aria-label="Menu lainnya">
            <Icon name="menu" size={18} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-redink" />}
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-11 w-56 rounded-2xl border border-line bg-sheet p-1.5 shadow-[0_18px_40px_-18px_rgb(27_35_51/0.35)]">
              {MORE.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-paper">
                  <Icon name={n.icon} size={18} /> {n.label}
                  {n.href === "/notifikasi" && unread > 0 && <span className="ml-auto rounded-full bg-redink px-2 text-xs font-bold text-white">{unread}</span>}
                </Link>
              ))}
            </div>
          )}
          <Link href="/bantuan" className="grid size-9 place-items-center rounded-full bg-redink-wash text-redink" aria-label="Butuh bantuan sekarang">
            <Icon name="phone" size={18} />
          </Link>
          <Link href="/profil" className="grid size-9 place-items-center rounded-full bg-ink text-xs font-bold text-white" aria-label="Profil">
            {initials}
          </Link>
        </div>
      </header>

      <main id="isi" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
        {/* Page always renders (keeps the segment in the server render); shown once the store has loaded. */}
        {!(ready && user) && <div className="h-64 animate-pulse rounded-3xl bg-line/40" aria-label="Memuat" />}
        <div hidden={!(ready && user)}>{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-[0.68rem] font-semibold ${active(n.href) ? "text-pen" : "text-ink-soft"}`}
          >
            <Icon name={n.icon} size={22} />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
