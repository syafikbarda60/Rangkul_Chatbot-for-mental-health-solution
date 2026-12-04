"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { MoodChart } from "@/components/MoodChart";
import { PageHeader, panel } from "@/components/kit";
import { MOODS } from "@/lib/data";
import { fmtDate, startOfDay } from "@/lib/format";
import { useRangkul } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";

export default function Ringkasan() {
  const { tasks, journals, sessions, blocks } = useRangkul();
  const [offset, setOffset] = useState(0);

  const end = startOfDay(new Date());
  end.setDate(end.getDate() - offset * 7);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  const inWeek = (iso: string) => { const d = new Date(iso); return d >= start && d < new Date(+end + 864e5); };

  const done = tasks.filter((t) => t.status === "done" && inWeek(t.deadline));
  const due = tasks.filter((t) => inWeek(t.deadline));
  const late = due.filter((t) => t.status !== "done" && new Date(t.deadline) < new Date());
  const weekJournals = journals.filter((j) => inWeek(j.createdAt));
  const chats = sessions.filter((s) => inWeek(s.lastMessageAt) && s.messages.some((m) => m.role === "user")).length;
  const studied = blocks.filter((b) => inWeek(b.start)).reduce((h, b) => h + (+new Date(b.end) - +new Date(b.start)) / 36e5, 0);
  const tally = MOODS.map((m) => ({ ...m, n: weekJournals.filter((j) => j.mood === m.key).length }));
  const top = [...tally].sort((a, b) => b.n - a.n)[0];
  const heavyDays = weekJournals.filter((j) => j.mood === "berat" || j.mood === "lelah").length;

  // ponytail: rule-based stand-in for the weekly AI summary (PRD P2).
  const advice =
    weekJournals.length === 0 ? "Minggu ini belum ada catatan jurnal. Coba check-in mood setiap malam, cukup satu ketukan."
    : heavyDays >= 3 ? `Kamu merasa lelah atau berat di ${heavyDays} hari. Minggu depan, coba sisihkan satu malam tanpa tugas dan cicil tugas besar lebih awal.`
    : late.length > 0 ? `${late.length} tugas lewat tenggat. Minta Rangkul membagi waktu begitu tugas baru masuk, supaya tidak menumpuk di satu hari.`
    : "Minggu yang cukup seimbang. Pertahankan ritme yang membuatmu merasa baik.";

  const stats = [
    { label: "tugas selesai", value: `${done.length}/${due.length}` },
    { label: "jam blok belajar", value: studied.toFixed(1).replace(".0", "").replace(".", ",") },
    { label: "catatan jurnal", value: weekJournals.length },
    { label: "sesi curhat", value: chats },
  ];

  return (
    <>
      <PageHeader title="Ringkasan mingguan" lead="Rangkuman tugas, mood, dan saran untuk minggu berikutnya." />

      <div className="mb-5 flex items-center gap-2">
        <Button onClick={() => setOffset(offset + 1)} variant="ghost" size="sm" aria-label="Minggu sebelumnya"><Icon name="left" /></Button>
        <p className="min-w-44 text-center font-display text-lg font-medium">{offset === 0 ? "7 hari terakhir" : `${fmtDate(start)} - ${fmtDate(end)}`}</p>
        <Button onClick={() => setOffset(Math.max(0, offset - 1))} disabled={offset === 0} variant="ghost" size="sm" className="disabled:opacity-30" aria-label="Minggu berikutnya"><Icon name="right" /></Button>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`${panel} px-5 py-4`}>
            <dd className="font-display text-2xl font-medium tabular-nums">{s.value}</dd>
            <dt className="text-sm text-ink-soft">{s.label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className={`${panel} p-4 sm:p-5`}>
          <h2 className="text-base font-medium">Mood harian</h2>
          <div className="mt-4"><MoodChart journals={journals} end={end} /></div>
        </section>
        <section className={`${panel} p-4 sm:p-5`}>
          <h2 className="text-base font-medium">Sebaran mood</h2>
          <ul className="mt-4 space-y-3">
            {tally.map((m) => (
              <li key={m.key} className="grid grid-cols-[84px_1fr_24px] items-center gap-3 text-sm">
                <span className="font-semibold">{m.label}</span>
                <span className="h-3 overflow-hidden rounded-full bg-line/60">
                  <span className="block h-full rounded-full" style={{ width: `${weekJournals.length ? (m.n / weekJournals.length) * 100 : 0}%`, background: m.color, boxShadow: "inset 0 0 0 1px rgb(27 35 51 / .15)" }} />
                </span>
                <span className="text-right text-ink-soft">{m.n}</span>
              </li>
            ))}
          </ul>
          {top.n > 0 && <p className="mt-4 text-sm text-ink-soft">Paling sering merasa {top.label.toLowerCase()}.</p>}
        </section>
      </div>

      <section className={`${panel} mt-6 flex flex-col gap-4 p-6 sm:flex-row sm:items-center`}>
        <span className="neu-inset-sm grid size-14 shrink-0 place-items-center rounded-2xl"><LogoMark size={36} /></span>
        <p className="flex-1 leading-relaxed">{advice}</p>
        <Link href="/curhat?mulai=atur" className={`${buttonVariants()} shrink-0`}>Atur minggu depan</Link>
      </section>
    </>
  );
}
