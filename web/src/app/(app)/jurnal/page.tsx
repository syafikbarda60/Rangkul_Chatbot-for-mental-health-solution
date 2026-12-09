"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MoodChart } from "@/components/MoodChart";
import { Empty, input, PageHeader, panel } from "@/components/kit";
import { MOODS, moodOf, todayPrompt } from "@/lib/data";
import { fmtDayLong, fmtTime } from "@/lib/format";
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
  const [saved, setSaved] = useState("");

  const sorted = [...journals].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const shown = query ? sorted.filter((j) => j.content.toLowerCase().includes(query.toLowerCase())) : sorted;
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;

  function startEdit(j: Journal) {
    setEditing(j); setMood(j.mood); setContent(j.content); setSaved("");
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
    setSaved(editing ? "Jurnal diperbarui." : "Jurnal tersimpan. Terima kasih sudah menulis hari ini.");
    reset();
  }
  function remove(j: Journal) {
    if (!confirm("Hapus catatan jurnal ini? Isinya tidak bisa dikembalikan.")) return;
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
          {saved && <p role="status" className="mt-3 rounded-2xl bg-mint/60 px-4 py-2.5 text-sm font-semibold text-mint-deep">{saved}</p>}
        </section>

        <section className={`${panel} p-4 sm:p-5`} aria-label="Mood 7 hari">
          <h2 className="text-base font-medium">Mood 7 hari terakhir</h2>
          <div className="mt-4"><MoodChart journals={journals} /></div>
        </section>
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
