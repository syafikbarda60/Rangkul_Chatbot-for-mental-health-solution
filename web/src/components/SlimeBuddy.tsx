"use client";
// A small Rangkul at the bottom right of every app page. On each page it changes mood and says one line
// about that page (from your own data), which fades after a few seconds. Tap it: it squishes and opens
// quick links. Stills, not the 3D model, so it costs nothing on slow phones.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { writingStreak } from "@/lib/format";
import { useRangkul } from "@/lib/store";

type Say = { mood: string; text: string };

function lineFor(path: string, s: ReturnType<typeof useRangkul>, now: number): Say {
  const open = s.tasks.filter((t) => t.status !== "done");
  const late = open.filter((t) => +new Date(t.deadline) < now).length;
  const soon = open.filter((t) => { const d = +new Date(t.deadline) - now; return d >= 0 && d < 7 * 864e5; }).length;
  const name = s.user?.name?.split(" ")[0] ?? "kamu";
  const streak = writingStreak(s.journals, new Date(now));
  if (path.startsWith("/dashboard")) return soon
    ? { mood: "greet", text: `Hai, ${name}! Ada ${soon} task dalam 7 hari ke depan. Kita cicil pelan-pelan, ya.` }
    : { mood: "happy", text: `Hai, ${name}! Minggu ini kelihatan lega. Nikmati, ya.` };
  if (path.startsWith("/tugas")) return late
    ? { mood: "worried", text: `${late} task sudah lewat tenggat. Mulai dari yang paling kecil dulu, ya.` }
    : { mood: "nod", text: "Kalau sudah selesai, seret kartunya ke Done. Rasanya puas!" };
  if (path.startsWith("/jurnal")) return streak.current
    ? { mood: "celebrate", text: `Streak menulismu ${streak.current} hari. ${streak.wroteToday ? "Hari ini sudah, hebat!" : "Satu kalimat lagi hari ini?"}` }
    : { mood: "reading", text: "Satu kalimat saja sudah cukup untuk hari ini." };
  if (path.startsWith("/perasaan")) return { mood: "empathy", text: "Semua perasaan boleh hadir di sini, yang cerah maupun yang berat." };
  if (path.startsWith("/napas")) return { mood: "calm-breathing", text: "Tarik napas pelan-pelan bareng aku, ya." };
  if (path.startsWith("/asesmen")) return { mood: "thinking", text: "Ini bukan diagnosis, cuma cara mengenal dirimu sedikit lebih dekat." };
  if (path.startsWith("/konsultasi")) return { mood: "hug", text: "Ngobrol dengan konselor itu langkah yang berani." };
  if (path.startsWith("/notifikasi")) return { mood: "surprised", text: "Ini kabar terbaru buatmu." };
  if (path.startsWith("/profil")) return { mood: "shy", text: "Datamu hanya bisa dibaca oleh kamu." };
  return { mood: "idle", text: "Aku di sini kalau kamu butuh." };
}

const QUICK = [
  { href: "/curhat", label: "Curhat sekarang", icon: "chat" },
  { href: "/tugas", label: "Lihat task", icon: "tasks" },
  { href: "/napas", label: "Latihan napas", icon: "heart" },
] as const;

export function SlimeBuddy() {
  const path = usePathname();
  const store = useRangkul();
  const [now] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [shownOn, setShownOn] = useState<string | null>(null); // the page whose line is showing
  const [pokes, setPokes] = useState(0);

  // A new page: say its line shortly after it opens, then let it fade.
  useEffect(() => {
    const show = setTimeout(() => { setShownOn(path); setOpen(false); }, 600);
    const hide = setTimeout(() => setShownOn(null), 7000);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [path]);

  // Curhat already has the slime, full size.
  if (!store.ready || !store.user || path.startsWith("/curhat")) return null;
  const say = lineFor(path, store, now);
  const talking = open || shownOn === path;

  return (
    <div className="pointer-events-none fixed bottom-24 right-4 z-20 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
      <div
        role="status"
        aria-live="polite"
        className={`neu-raised-sm pointer-events-auto relative max-w-64 origin-bottom-right rounded-2xl bg-background px-4 py-3 text-sm leading-snug transition-[opacity,transform] duration-300 ${talking ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0"}`}
      >
        <p>{talking ? say.text : ""}</p>
        {open && (
          <div className="mt-3 grid gap-1.5">
            {QUICK.filter((q) => !path.startsWith(q.href)).map((q) => (
              <Link key={q.href} href={q.href} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-2.5 py-2 font-medium text-pen hover:bg-pen-wash">
                <Icon name={q.icon} size={16} /> {q.label}
              </Link>
            ))}
          </div>
        )}
        <span aria-hidden="true" className="absolute -bottom-1.5 right-7 size-3 rotate-45 bg-background" />
      </div>
      <button
        type="button"
        aria-label={open ? "Tutup sapaan Rangkul" : "Sapa Rangkul"}
        aria-expanded={open}
        onClick={() => { setOpen((o) => !o); setPokes((n) => n + 1); }}
        className="neu-raised group pointer-events-auto relative grid size-16 place-items-center rounded-full transition-transform hover:-translate-y-0.5 active:scale-95"
      >
        <span className={talking ? "motion-safe:animate-[pop-bob_0.9s_ease-in-out_3]" : ""}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a small still, swapped per mood */}
          <img
            key={pokes}
            src={`/landing/slime/stills/${open ? "happy" : say.mood}.webp`}
            alt=""
            className={`block size-14 object-contain ${pokes ? "motion-safe:animate-[slime-squish_0.45s_ease-out]" : ""}`}
          />
        </span>
        {!talking && <span aria-hidden="true" className="absolute right-0.5 top-0.5 size-3 rounded-full border-2 border-background bg-mint-deep" />}
      </button>
    </div>
  );
}
