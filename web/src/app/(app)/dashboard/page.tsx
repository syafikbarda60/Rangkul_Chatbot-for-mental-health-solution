"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { WeekChart } from "@/components/WeekChart";
import { btn, panel } from "@/components/ui";
import { MOODS, moodOf } from "@/lib/data";
import { dueLabel, fmtDate, fmtDayLong, fmtDayShort, fmtTime, greeting, sameDay } from "@/lib/format";
import { proactiveGreeting } from "@/lib/mock-ai";
import { act, uid, useRangkul } from "@/lib/store";
import type { Mood } from "@/lib/types";
import { weekLoad } from "@/lib/workload";

// Today is marked by the highlighter column, so labels stay short enough for phones.
const LEVEL = {
  ringan: { label: "Ringan", tone: "bg-mint text-mint-deep" },
  sedang: { label: "Sedang", tone: "bg-stabilo-wash text-[#7a6a00]" },
  berat: { label: "Berat", tone: "bg-redink-wash text-redink" },
};

export default function Dashboard() {
  const { user, tasks, courses, blocks, bookings, journals } = useRangkul();
  const load = useMemo(() => weekLoad(tasks), [tasks]);
  const color = (cid: string | null) => courses.find((c) => c.id === cid)?.color ?? "#8a93a6";
  const course = (cid: string | null) => courses.find((c) => c.id === cid)?.name;
  const checkIn = proactiveGreeting(load, courses);

  const upcoming = tasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
    .slice(0, 5);
  const todayMood = journals.find((j) => sameDay(j.createdAt, new Date()))?.mood;
  const now = new Date();
  const agenda = [
    ...blocks.map((b) => ({ id: b.id, title: b.title, start: b.start, end: b.end, kind: b.createdBy === "ai" ? "Blok dari saran AI" : "Blok belajar" })),
    ...bookings.map((b) => ({ id: b.id, title: "Sesi konsultasi", start: b.start, end: b.end, kind: b.status === "menunggu" ? "Menunggu konfirmasi" : "Terkonfirmasi" })),
  ]
    .filter((a) => new Date(a.end) > now)
    .sort((a, b) => +new Date(a.start) - +new Date(b.start))
    .slice(0, 4);

  function checkMood(mood: Mood) {
    act((s) => {
      const today = s.journals.find((j) => sameDay(j.createdAt, new Date()) && !j.content);
      if (today) today.mood = mood;
      else s.journals.unshift({ id: uid(), mood, content: "", createdAt: new Date().toISOString() });
    });
  }
  const toggle = (id: string) => act((s) => { const t = s.tasks.find((x) => x.id === id); if (t) t.status = t.status === "done" ? "todo" : "done"; });

  return (
    <>
      <header className="mb-6">
        <h1 className="text-3xl font-bold md:text-[2.4rem]">{greeting()}, {user?.name.split(" ")[0]}.</h1>
        <p className="mt-1 text-ink-soft capitalize">{fmtDayLong(now)}</p>
      </header>

      {checkIn && (
        <section aria-label="Sapaan dari Rangkul" className="mb-6 flex flex-col gap-4 rounded-3xl bg-ink p-5 text-white sm:flex-row sm:items-center sm:p-6">
          <LogoMark size={40} />
          <p className="flex-1 leading-relaxed">{checkIn}</p>
          <div className="flex shrink-0 gap-2">
            <Link href="/curhat?mulai=atur" className="rounded-full bg-stabilo px-4 py-2 text-sm font-bold text-ink">Bagi waktunya</Link>
            <Link href="/curhat" className="rounded-full border border-white/30 px-4 py-2 text-sm font-semibold">Cerita dulu</Link>
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Beban 7 hari ke depan</h2>
              <span className={`rounded-lg px-2.5 py-1 text-sm font-bold ${LEVEL[load.level].tone}`}>{LEVEL[load.level].label}</span>
            </div>
            <WeekChart
              compact
              days={load.days.map((d, i) => ({
                key: d.date.toISOString(),
                label: fmtDayShort(d.date),
                date: fmtDate(d.date),
                today: i === 0,
                items: d.tasks.map((t) => ({ title: t.title, color: color(t.courseId) })),
              }))}
            />
            {load.overdue.length > 0 && (
              <p className="mt-4 rounded-2xl bg-redink-wash px-4 py-2.5 text-sm font-semibold text-redink">
                {load.overdue.length} tugas sudah lewat tenggat. <Link href="/tugas" className="underline">Lihat di Tugas</Link>
              </p>
            )}
          </section>

          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-bold">Tenggat terdekat</h2>
              <Link href="/tugas" className={btn.quiet}>Semua tugas</Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-ink-soft">Tidak ada tugas terbuka. Nikmati jedanya.</p>
            ) : (
              <ul className="divide-y divide-line">
                {upcoming.map((t) => {
                  const late = new Date(t.deadline) < now;
                  return (
                    <li key={t.id} className="flex items-center gap-3 py-3">
                      <input type="checkbox" aria-label={`Tandai selesai: ${t.title}`} className="size-5 shrink-0 accent-pen" checked={false} onChange={() => toggle(t.id)} />
                      <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: color(t.courseId) }} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{t.title}</p>
                        <p className="text-sm text-ink-soft">{course(t.courseId) ?? "Tanpa mata kuliah"}</p>
                      </div>
                      <span className={`shrink-0 text-sm font-semibold ${late ? "text-redink" : "text-ink-soft"}`}>{dueLabel(t.deadline)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className={`${panel} p-5 sm:p-6`}>
            <h2 className="text-xl font-bold">Gimana perasaanmu hari ini?</h2>
            <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Mood hari ini">
              {MOODS.map((m) => (
                <button
                  key={m.key}
                  role="radio"
                  aria-checked={todayMood === m.key}
                  onClick={() => checkMood(m.key)}
                  className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors ${todayMood === m.key ? "border-ink text-ink" : "border-line text-ink-soft hover:border-ink/30"}`}
                  style={todayMood === m.key ? { background: m.color } : undefined}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              {todayMood ? `Tercatat: ${moodOf(todayMood).label.toLowerCase()}. ` : ""}
              <Link href="/jurnal" className="font-semibold text-pen hover:underline">Tulis jurnal hari ini</Link>
            </p>
          </section>

          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-bold">Agenda</h2>
              <Link href="/kalender" className={btn.quiet}>Kalender</Link>
            </div>
            {agenda.length === 0 ? (
              <p className="py-4 text-sm text-ink-soft">Belum ada blok belajar. Minta Rangkul membagi waktumu di Curhat.</p>
            ) : (
              <ul className="space-y-2.5">
                {agenda.map((a) => (
                  <li key={a.id} className="flex gap-3 rounded-2xl bg-paper p-3">
                    <div className="w-14 shrink-0 text-center">
                      <p className="text-xs font-semibold capitalize text-ink-soft">{fmtDayShort(a.start)}</p>
                      <p className="font-display text-lg font-bold leading-tight">{fmtTime(a.start)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{a.title}</p>
                      <p className="text-xs text-ink-soft">{a.kind}, sampai {fmtTime(a.end)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Link href="/konsultasi" className="flex items-center gap-4 rounded-3xl bg-mint p-5 hover:brightness-[0.98]">
            <span className="grid size-11 place-items-center rounded-2xl bg-sheet text-mint-deep"><Icon name="consult" /></span>
            <span>
              <span className="block font-display text-lg font-bold">Butuh teman bicara profesional?</span>
              <span className="text-sm text-ink/75">Jadwalkan sesi dengan psikolog atau konselor.</span>
            </span>
          </Link>
        </div>
      </div>
    </>
  );
}
