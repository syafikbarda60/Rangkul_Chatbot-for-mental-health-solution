"use client";
import { PopHost } from "./Pop";
import { SlimeBuddy } from "./SlimeBuddy";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { autoBlocks } from "@/lib/mock-ai";
import { notifications } from "@/lib/notifications";
import { act, dismissSyncError, uid, useRangkul } from "@/lib/store";
import { Icon, type IconName } from "./Icon";
import { motion } from "motion/react";
import { Logo, LogoMark } from "./Logo";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Badge } from "./ui/badge";

export const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/tugas", label: "Task", icon: "tasks" },
  { href: "/curhat", label: "Curhat", icon: "chat" },
  { href: "/jurnal", label: "Jurnal", icon: "journal" },
  { href: "/konsultasi", label: "Konsultasi", icon: "consult" },
];
// Carried over from the earlier app; secondary to the six PRD destinations.
const MORE: { href: string; label: string; icon: IconName }[] = [
  { href: "/perasaan", label: "Perjalanan perasaan", icon: "mood" },
  { href: "/napas", label: "Latihan napas", icon: "heart" },
  { href: "/asesmen", label: "Asesmen", icon: "check" },
  { href: "/notifikasi", label: "Notifikasi", icon: "bell" },
];

const SEEN = "rangkul:notified";

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const store = useRangkul();
  const { user, ready, signedOut } = store;
  const [menuOpen, setMenuOpen] = useState(false);
  const [slim, setSlim] = useState(false);
  const read = new Set(store.readNotifs);
  const unread = ready ? notifications(store).filter((n) => !read.has(n.id)).length : 0;

  // The session ran out while the page was open (proxy.ts checks it on each page load; the API on each request).
  useEffect(() => {
    if (signedOut) router.replace(`/masuk?lanjut=${encodeURIComponent(path)}`);
  }, [signedOut, path, router]);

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

  // The sidebar folds to an icon rail and remembers it; the head script (app/layout) applies it before paint.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the attribute the head script set
  useEffect(() => setSlim(document.documentElement.dataset.nav === "slim"), []);
  const fold = (next = !slim) => {
    if (next) document.documentElement.dataset.nav = "slim";
    else delete document.documentElement.dataset.nav;
    try { localStorage.setItem("rk-nav", next ? "slim" : "wide"); } catch {}
    setSlim(next);
  };
  // "[" folds or unfolds it from anywhere, except while typing.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "[" || e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, [contenteditable=true]")) return;
      fold();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });

  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  // Neumorphic nav: the current page sits pressed into the surface, the rest lift on hover.
  const item = (on: boolean) =>
    `flex items-center gap-3 rounded-2xl px-3 font-medium transition-[box-shadow,color] duration-150 ${
      on ? "neu-inset-sm text-pen" : "text-ink-soft hover:neu-raised-sm hover:text-ink"
    }`;
  const count = unread > 0 && <Badge variant="destructive" className="ml-auto">{unread}</Badge>;
  const initials = (user?.name ?? "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="paper min-h-dvh transition-[grid-template-columns] duration-300 ease-out lg:grid lg:grid-cols-[var(--nav-w)_1fr]">
      <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-pen focus:px-4 focus:py-2 focus:text-white">
        Lewati ke konten
      </a>

      {/* Desktop sidebar: a raised paper strip. The current page sits in a pressed groove that slides between
          items, its icon inked blue and its name underlined with the stabilo. Folds to an icon rail with
          name tips on hover ("[" or the arrow button), and stays as you left it. */}
      <aside className="sticky top-0 hidden h-dvh p-3 pr-0 lg:block" aria-label="Menu samping">
        {/* Never scrolls: rows and gaps tighten on short screens (short:, tiny:) so every item fits. Folded, the name
            tips are position: fixed, each at the height of the item under the pointer or focus. */}
        <div onPointerOver={tipAt} onFocus={tipAt} className="neu-raised flex h-full flex-col rounded-[1.75rem] px-3 py-4 short:py-3 tiny:py-2 slim:px-2.5">
          <div className="flex items-center gap-2 pl-2 slim:flex-col slim:gap-3 slim:pl-0 slim:short:gap-1.5 slim:tiny:gap-1">
            <span className="min-w-0 flex-1 slim:hidden"><Logo href="/dashboard" /></span>
            <Link href="/dashboard" className="hidden slim:block" aria-label="Rangkul, ke dashboard"><LogoMark size={36} /></Link>
            <button
              onClick={() => fold()}
              aria-expanded={!slim}
              aria-label={slim ? "Lebarkan menu" : "Ciutkan menu"}
              title={`${slim ? "Lebarkan" : "Ciutkan"} menu  [`}
              className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft transition hover:neu-raised-sm hover:text-ink active:neu-pressed"
            >
              <Icon name={slim ? "right" : "left"} size={16} />
            </button>
          </div>

          <nav aria-label="Navigasi utama" className="mt-6 flex flex-col gap-1 short:mt-3 short:gap-0.5 tiny:mt-2 tiny:gap-0">
            {NAV.map((n) => <NavItem key={n.href} n={n} on={active(n.href)} />)}
          </nav>
          <p className="mb-1 mt-5 px-3 text-xs font-medium text-ink-soft short:mt-3 tiny:mb-0.5 tiny:mt-2 slim:hidden">Lainnya</p>
          <span aria-hidden="true" className="mx-auto my-4 hidden h-px w-8 bg-line short:my-2 tiny:my-1.5 slim:block" />
          <nav aria-label="Navigasi tambahan" className="flex flex-col gap-1 short:gap-0.5 tiny:gap-0">
            {MORE.map((n) => <NavItem key={n.href} n={n} on={active(n.href)} badge={n.href === "/notifikasi" ? unread : 0} />)}
          </nav>

          <div className="mt-auto space-y-2 pt-6 short:space-y-1 short:pt-3 tiny:space-y-0.5 tiny:pt-2">
            <Link href="/bantuan" className="group relative flex items-center gap-3 rounded-2xl p-1.5 pr-3 short:py-1 tiny:py-0.5 text-sm font-medium text-redink transition hover:neu-raised-sm slim:justify-center slim:pr-1.5">
              <span className="grid size-9 shrink-0 short:size-8 place-items-center rounded-xl bg-redink-wash"><Icon name="phone" size={18} /></span>
              <span className={TIP}>Butuh bantuan sekarang</span>
            </Link>
            <Link href="/profil" aria-current={active("/profil") ? "page" : undefined} className={`group relative flex items-center gap-3 rounded-2xl p-1.5 pr-3 short:py-1 tiny:py-0.5 transition slim:justify-center slim:pr-1.5 ${active("/profil") ? "neu-inset-sm" : "hover:neu-raised-sm"}`}>
              <span className="neu-raised-sm grid size-9 shrink-0 short:size-8 place-items-center rounded-full text-sm font-medium text-pen">{initials}</span>
              <span className={`min-w-0 ${TIP}`}>
                <span className="block truncate text-sm font-semibold">{user?.name ?? "Memuat..."}</span>
                <span className="block truncate text-xs text-ink-soft slim:hidden">Profil dan privasi</span>
              </span>
            </Link>
          </div>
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

      <main id="isi" className={path === "/curhat" ? "w-full min-w-0 lg:h-dvh lg:p-3" : "mx-auto w-full min-w-0 max-w-6xl px-4 pb-48 pt-6 sm:px-6 lg:px-10 lg:pb-32 lg:pt-9"}>
        {/* Page always renders (keeps the segment in the server render); shown once the store has loaded. */}
        {!(ready && user) && <div className="neu-inset h-64 animate-pulse rounded-2xl" aria-label="Memuat" />}
        <div hidden={!(ready && user)} className="h-full">{children}</div>
      </main>
      {store.syncError && (
        <div role="alert" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-lg">
          <span className="flex-1">Perubahan terakhir belum tersimpan: {store.syncError} Data dimuat ulang dari server.</span>
          <button type="button" onClick={dismissSyncError} className="font-medium text-stabilo underline-offset-2 hover:underline">Tutup</button>
        </div>
      )}
      <PopHost />
      <SlimeBuddy />

      {/* Mobile bottom nav */}
      <nav aria-label="Navigasi utama" className="neu-raised fixed inset-x-3 bottom-3 z-30 grid grid-cols-6 rounded-2xl p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center gap-0.5 rounded-2xl px-0.5 py-1.5 text-[clamp(0.56rem,2.6vw,0.66rem)] font-medium ${active(n.href) ? "neu-inset-sm text-pen" : "text-ink-soft"}`}
          >
            <Icon name={n.icon} size={22} />
            <span className="max-w-full truncate">{n.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** In the folded rail the name becomes a tip beside the icon, shown on hover or keyboard focus. */
function tipAt(e: React.SyntheticEvent) {
  const a = (e.target as HTMLElement).closest("a");
  if (!a) return;
  const r = a.getBoundingClientRect();
  a.style.setProperty("--tip-y", `${r.top + r.height / 2}px`);
}

const TIP = "truncate slim:pointer-events-none slim:fixed slim:left-[calc(var(--nav-w)+0.5rem)] slim:top-(--tip-y) slim:z-50 slim:-translate-y-1/2 slim:whitespace-nowrap slim:rounded-lg slim:bg-ink slim:px-2.5 slim:py-1 slim:text-xs slim:font-medium slim:text-white slim:opacity-0 slim:shadow-lg slim:transition-opacity slim:group-hover:opacity-100 slim:group-focus-visible:opacity-100";

function NavItem({ n, on, badge = 0 }: { n: { href: string; label: string; icon: IconName }; on: boolean; badge?: number }) {
  return (
    <Link href={n.href} aria-current={on ? "page" : undefined} className="group relative flex items-center gap-3 rounded-2xl p-1.5 pr-3 short:py-1 tiny:py-0.5 text-sm font-medium slim:justify-center slim:pr-1.5">
      {/* the pressed groove glides to the page you open */}
      {on && <motion.span layoutId="nav-groove" aria-hidden="true" className="neu-inset-sm absolute inset-0 rounded-2xl" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
      <span className={`relative grid size-9 shrink-0 short:size-8 place-items-center rounded-xl transition duration-200 ${on ? "bg-pen text-white shadow-[0_6px_14px_-6px_var(--pen)]" : "text-ink-soft group-hover:-translate-y-px group-hover:text-ink group-hover:neu-raised-sm"}`}>
        <Icon name={n.icon} size={18} />
        {badge > 0 && <span className="absolute -right-0.5 -top-0.5 hidden size-2.5 rounded-full bg-redink ring-2 ring-background slim:block" />}
      </span>
      <span className={`relative isolate ${on ? "text-ink" : "text-ink-soft group-hover:text-ink"} ${TIP}`}>
        {n.label}
        {/* the stabilo stroke under the current page's name */}
        <span aria-hidden="true" className={`absolute inset-x-0 bottom-0.5 -z-10 h-2 origin-left rounded-sm bg-stabilo/80 transition-transform duration-300 slim:hidden ${on ? "scale-x-100" : "scale-x-0"}`} />
      </span>
      {badge > 0 && <Badge variant="destructive" className="relative ml-auto slim:hidden">{badge}</Badge>}
    </Link>
  );
}
