"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { autoBlocks } from "@/lib/mock-ai";
import { notifications } from "@/lib/notifications";
import { act, uid, useRangkul } from "@/lib/store";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./Logo";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Badge } from "./ui/badge";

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
  { href: "/napas", label: "Latihan napas", icon: "heart" },
  { href: "/asesmen", label: "Asesmen", icon: "check" },
  { href: "/ringkasan", label: "Ringkasan mingguan", icon: "spark" },
  { href: "/notifikasi", label: "Notifikasi", icon: "bell" },
];

const SEEN = "rangkul:notified";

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

  // Penjadwalan otomatis: with it on, open tasks get study blocks without being asked (lib/mock-ai).
  // Safe to rerun: a task with a block ahead is skipped, so the second pass adds nothing.
  useEffect(() => {
    if (!ready || !store.autoPlan) return;
    const add = autoBlocks(store.tasks, store.blocks);
    if (add.length) act((s) => { add.forEach((b) => s.blocks.push({ ...b, id: uid() })); });
  }, [ready, store.autoPlan, store.tasks, store.blocks]);

  // System notifications for new check-ins and reminders while Rangkul is open (permission asked in Profil).
  // ponytail: no service worker or push server yet, so nothing arrives while every tab is closed.
  useEffect(() => {
    if (!ready || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const tick = () => {
      const seen = new Set<string>(JSON.parse(localStorage.getItem(SEEN) ?? "[]"));
      const done = new Set(store.readNotifs);
      const fresh = notifications(store).filter((n) => !done.has(n.id) && !seen.has(n.id));
      for (const n of fresh) {
        const sys = new Notification(n.title, { body: n.body, icon: "/icon-192.png", tag: n.id });
        sys.onclick = () => { window.focus(); router.push(n.href); };
      }
      if (fresh.length) localStorage.setItem(SEEN, JSON.stringify([...seen, ...fresh.map((n) => n.id)].slice(-300)));
    };
    tick();
    const timer = setInterval(tick, 15 * 60e3);
    return () => clearInterval(timer);
  }, [ready, store, router]);

  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  // Neumorphic nav: the current page sits pressed into the surface, the rest lift on hover.
  const item = (on: boolean) =>
    `flex items-center gap-3 rounded-2xl px-3 font-medium transition-[box-shadow,color] duration-150 ${
      on ? "neu-inset-sm text-pen" : "text-ink-soft hover:neu-raised-sm hover:text-ink"
    }`;
  const count = unread > 0 && <Badge variant="destructive" className="ml-auto">{unread}</Badge>;
  const initials = (user?.name ?? "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="paper min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-pen focus:px-4 focus:py-2 focus:text-white">
        Lewati ke konten
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto px-4 py-6 lg:flex">
        <div className="px-2"><Logo href="/dashboard" /></div>
        <nav aria-label="Navigasi utama" className="mt-6 flex flex-col gap-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={`${item(active(n.href))} py-2 text-sm`}
            >
              <Icon name={n.icon} size={18} /> {n.label}
            </Link>
          ))}
        </nav>
        <p className="mb-1 mt-5 px-3 text-xs font-medium text-ink-soft">Lainnya</p>
        <nav aria-label="Navigasi tambahan" className="flex flex-col gap-1">
          {MORE.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n.href) ? "page" : undefined}
              className={`${item(active(n.href))} py-2 text-sm`}
            >
              <Icon name={n.icon} size={18} /> {n.label}
              {n.href === "/notifikasi" && count}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <Link href="/bantuan" className="neu-raised-sm flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-redink transition-transform hover:-translate-y-px active:neu-pressed">
            <Icon name="phone" /> Butuh bantuan sekarang
          </Link>
          <Link href="/profil" className={`${item(active("/profil"))} py-2`}>
            <span className="neu-raised-sm grid size-9 shrink-0 place-items-center rounded-full text-sm font-medium text-pen">{initials}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{user?.name ?? "Memuat..."}</span>
              <span className="block truncate text-xs text-ink-soft">Profil dan privasi</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo href="/dashboard" />
        <div className="flex items-center gap-2.5">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger className="neu-raised-sm relative grid size-10 place-items-center rounded-full active:neu-pressed" aria-label="Menu lainnya">
              <Icon name="menu" size={18} />
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-redink" />}
            </SheetTrigger>
            <SheetContent side="right" className="w-72 gap-2 px-4 pt-16">
              <SheetTitle className="sr-only">Menu lainnya</SheetTitle>
              <SheetDescription className="sr-only">Halaman tambahan Rangkul</SheetDescription>
              {MORE.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className={`${item(active(n.href))} py-3 text-sm`}>
                  <Icon name={n.icon} size={18} /> {n.label}
                  {n.href === "/notifikasi" && count}
                </Link>
              ))}
              <Link href="/profil" onClick={() => setMenuOpen(false)} className={`${item(active("/profil"))} py-3 text-sm`}>
                <Icon name="lock" size={18} /> Profil dan privasi
              </Link>
            </SheetContent>
          </Sheet>
          <Link href="/bantuan" className="neu-raised-sm grid size-10 place-items-center rounded-full text-redink active:neu-pressed" aria-label="Butuh bantuan sekarang">
            <Icon name="phone" size={18} />
          </Link>
          <Link href="/profil" className="neu-raised-sm grid size-10 place-items-center rounded-full text-xs font-medium text-pen active:neu-pressed" aria-label="Profil">
            {initials}
          </Link>
        </div>
      </header>

      <main id="isi" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-9">
        {/* Page always renders (keeps the segment in the server render); shown once the store has loaded. */}
        {!(ready && user) && <div className="neu-inset h-64 animate-pulse rounded-2xl" aria-label="Memuat" />}
        <div hidden={!(ready && user)}>{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav aria-label="Navigasi utama" className="neu-raised fixed inset-x-3 bottom-3 z-30 grid grid-cols-6 rounded-2xl p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[0.66rem] font-medium ${active(n.href) ? "neu-inset-sm text-pen" : "text-ink-soft"}`}
          >
            <Icon name={n.icon} size={22} />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
