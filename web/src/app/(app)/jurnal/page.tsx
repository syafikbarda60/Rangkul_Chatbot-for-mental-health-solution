"use client";
import { ask, cheer } from "@/components/Pop";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { CountUp } from "@/components/ink";
import { MoodChart } from "@/components/MoodChart";
import { Empty, input, PageHeader, panel } from "@/components/kit";
import { MOODS, moodOf, todayPrompt } from "@/lib/data";
import { fmtDayLong, fmtDayShort, fmtTime, STREAK_MILESTONES, writingStreak } from "@/lib/format";
import { act, uid, useRangkul } from "@/lib/store";
import type { Journal, Mood } from "@/lib/types";
import { Button, buttonVariants } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export default function JurnalPage() {
  const { journals } = useRangkul();
  const [editing, setEditing] = useState<Journal | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);
  const [content, setContent] = useState("");
  const [query, setQuery] = useState("");

  const sorted = [...journals].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const shown = query ? sorted.filter((j) => j.content.toLowerCase().includes(query.toLowerCase())) : sorted;
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const streak = writingStreak(journals);

  function startEdit(j: Journal) {
    setEditing(j); setMood(j.mood); setContent(j.content);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function reset() { setEditing(null); setMood(null); setContent(""); }

  function save() {
    if (!mood || !content.trim()) return;
    act((s) => {
      const j = editing && s.journals.find((x) => x.id === editing.id);
      if (j) Object.assign(j, { mood, content: content.trim() });
      else s.journals.unshift({ id: uid(), mood, content: content.trim(), createdAt: new Date().toISOString() });
    });
    // The first written entry of the day grows the streak: say so, and celebrate the milestones.
    const after = writingStreak([...journals.filter((x) => x.id !== editing?.id), { content, createdAt: editing?.createdAt ?? new Date().toISOString() }]);
    if (!streak.wroteToday && after.wroteToday && STREAK_MILESTONES.includes(after.current))
      cheer(`Streak ${after.current} hari!`, `Kamu menulis ${after.current} hari berturut-turut. Kebiasaan kecil ini mulai jadi milikmu.`, "celebrate");
    else if (!streak.wroteToday && after.wroteToday)
      cheer(after.current > 1 ? `Streak ${after.current} hari` : "Streak dimulai", after.current > 1 ? "Satu hari lagi tercatat. Sampai jumpa besok." : "Hari pertama tercatat. Tulis lagi besok supaya streak-mu tumbuh.", "love");
    else if (editing) cheer("Jurnal diperbarui", "Catatanmu sudah tersimpan.", "nod");
    else cheer("Jurnal tersimpan", "Terima kasih sudah menulis hari ini. Itu langkah kecil yang berarti.", "love");
    reset();
  }
  async function remove(j: Journal) {
    if (!(await ask("Hapus catatan jurnal ini?", "Isinya tidak bisa dikembalikan."))) return;
    act((s) => { s.journals = s.journals.filter((x) => x.id !== j.id); });
    if (editing?.id === j.id) reset();
  }

  return (
    <>
      <PageHeader title="Jurnal" lead="Ruang menulis yang hanya bisa kamu baca. Pilih mood, lalu tulis sebanyak atau sesedikit yang kamu mau." actions={<Link href="/perasaan" className={buttonVariants({ variant: "outline" })}><Icon name="mood" size={18} /> Lihat perjalanan perasaan</Link>} />

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <section className={`${panel} p-4 sm:p-5`} aria-label="Tulis jurnal">
          <p className="font-display text-base font-medium">{editing ? `Mengubah catatan ${fmtDayLong(editing.createdAt)}` : todayPrompt()}</p>
          <ToggleGroup type="single" size="sm" spacing={3} className="mt-5" aria-label="Mood" value={mood ?? ""} onValueChange={(v) => v && setMood(v as Mood)}>
            {MOODS.map((m) => (
              <ToggleGroupItem key={m.key} value={m.key} className="gap-2">
                <span className="size-2.5 rounded-full" style={{ background: m.color }} />
                {m.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={9}
            maxLength={5000}
            aria-label="Isi jurnal"
            placeholder="Mulai dari satu kalimat saja..."
            className={`${input} mt-4 leading-relaxed`}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-ink-soft">{words} kata{!mood && content ? ". Pilih mood dulu sebelum menyimpan." : ""}</span>
            <div className="flex gap-2">
              {editing && <Button variant="outline" onClick={reset}>Batal</Button>}
              <Button onClick={save} disabled={!mood || !content.trim()}>{editing ? "Simpan perubahan" : "Simpan jurnal"}</Button>
            </div>
          </div>
        </section>

        <div className="space-y-5">
          {/* The writing streak: days in a row with written words, the last seven days, the next milestone */}
          <section className={`${panel} p-4 sm:p-5`} aria-label="Streak menulis">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- small mascot still */}
              <img src={`/landing/slime/stills/${streak.wroteToday ? "celebrate" : streak.current ? "excited" : "idle"}.webp`} alt="" className="size-16 shrink-0" />
              <div>
                <p className="font-display text-4xl font-medium leading-none tabular-nums"><CountUp value={streak.current} /> <span className="text-lg">hari</span></p>
                <p className="mt-1 text-sm text-ink-soft">menulis berturut-turut</p>
              </div>
            </div>
            <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label="Tujuh hari terakhir">
              {streak.week.map((d, i) => (
                <li key={+d.date} className="flex flex-col items-center gap-1">
                  <span className={`grid size-8 place-items-center rounded-full text-xs ${d.wrote ? "bg-pen text-white" : "neu-inset-sm text-ink-soft"} ${i === 6 ? "ring-2 ring-pen/40 ring-offset-2 ring-offset-background" : ""}`}>
                    {d.wrote ? <Icon name="check" size={14} /> : d.date.getDate()}
                  </span>
                  <span className="text-[0.7rem] capitalize text-ink-soft">{fmtDayShort(d.date)}</span>
                  <span className="sr-only">{d.wrote ? "menulis" : "tidak menulis"}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm font-medium">
              {streak.wroteToday ? "Hari ini sudah tercatat. Sampai jumpa besok." : streak.current ? "Tulis hari ini supaya streak-mu tidak putus." : "Tulis satu kalimat hari ini untuk memulai streak."}
            </p>
            {streak.next && (
              <div className="mt-3">
                <div className="neu-inset-sm h-2.5 overflow-hidden rounded-full p-0.5"><div className="h-full rounded-full bg-pen" style={{ width: `${(streak.current / streak.next) * 100}%` }} /></div>
                <p className="mt-1.5 text-xs text-ink-soft">{streak.next - streak.current} hari lagi menuju {streak.next} hari. Terbaikmu {streak.best} hari.</p>
              </div>
            )}
            {!streak.next && <p className="mt-1.5 text-xs text-ink-soft">Terbaikmu {streak.best} hari.</p>}
          </section>

          <section className={`${panel} p-4 sm:p-5`} aria-label="Mood 7 hari">
            <h2 className="text-base font-medium">Mood 7 hari terakhir</h2>
            <div className="mt-4"><MoodChart journals={journals} /></div>
          </section>
        </div>
      </div>

      <section className="mt-6" aria-label="Riwayat jurnal">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">Riwayat</h2>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari di jurnalmu" aria-label="Cari jurnal" className={`${input} max-w-xs`} />
        </div>
        {shown.length === 0 ? (
          <Empty title={query ? "Tidak ada catatan yang cocok" : "Belum ada catatan"}>{query ? "Coba kata lain." : "Tulis catatan pertamamu di atas."}</Empty>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {shown.map((j) => {
              const m = moodOf(j.mood);
              return (
                <li key={j.id} className={`${panel} flex flex-col p-4`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg px-2.5 py-0.5 text-sm font-semibold" style={{ background: m.color }}>{m.label}</span>
                    <span className="text-sm capitalize text-ink-soft">{fmtDayLong(j.createdAt)}, {fmtTime(j.createdAt)}</span>
                  </div>
                  <p className="mt-3 line-clamp-4 flex-1 whitespace-pre-wrap leading-relaxed">{j.content || <span className="text-ink-soft">Check-in mood tanpa catatan.</span>}</p>
                  <div className="mt-3 flex justify-end gap-1">
                    <Button onClick={() => startEdit(j)} variant="ghost" size="sm"><Icon name="edit" size={16} /> Ubah</Button>
                    <Button onClick={() => remove(j)} variant="ghost" size="sm" className="text-redink hover:text-redink"><Icon name="trash" size={16} /> Hapus</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
