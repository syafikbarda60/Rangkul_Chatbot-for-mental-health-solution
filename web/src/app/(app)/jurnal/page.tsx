"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MoodChart } from "@/components/MoodChart";
import { btn, Empty, input, PageHeader, panel } from "@/components/ui";
import { MOODS, moodOf, todayPrompt } from "@/lib/data";
import { fmtDayLong, fmtTime } from "@/lib/format";
import { act, uid, useRangkul } from "@/lib/store";
import type { Journal, Mood } from "@/lib/types";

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
      <PageHeader title="Jurnal" lead="Ruang menulis yang hanya bisa kamu baca. Pilih mood, lalu tulis sebanyak atau sesedikit yang kamu mau." />

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <section className={`${panel} p-5 sm:p-6`} aria-label="Tulis jurnal">
          <p className="font-display text-xl font-bold">{editing ? `Mengubah catatan ${fmtDayLong(editing.createdAt)}` : todayPrompt()}</p>
          <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Mood">
            {MOODS.map((m) => (
              <button
                key={m.key}
                role="radio"
                aria-checked={mood === m.key}
                onClick={() => setMood(m.key)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${mood === m.key ? "border-ink" : "border-line text-ink-soft hover:border-ink/30"}`}
                style={mood === m.key ? { background: m.color } : undefined}
              >
                {m.label}
              </button>
            ))}
          </div>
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
              {editing && <button onClick={reset} className={btn.ghost}>Batal</button>}
              <button onClick={save} disabled={!mood || !content.trim()} className={btn.primary}>{editing ? "Simpan perubahan" : "Simpan jurnal"}</button>
            </div>
          </div>
          {saved && <p role="status" className="mt-3 rounded-2xl bg-mint/60 px-4 py-2.5 text-sm font-semibold text-mint-deep">{saved}</p>}
        </section>

        <section className={`${panel} p-5 sm:p-6`} aria-label="Mood 7 hari">
          <h2 className="text-xl font-bold">Mood 7 hari terakhir</h2>
          <div className="mt-4"><MoodChart journals={journals} /></div>
        </section>
      </div>

      <section className="mt-8" aria-label="Riwayat jurnal">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Riwayat</h2>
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
                    <button onClick={() => startEdit(j)} className={btn.quiet}><Icon name="edit" size={16} /> Ubah</button>
                    <button onClick={() => remove(j)} className={`${btn.quiet} hover:bg-redink-wash hover:text-redink`}><Icon name="trash" size={16} /> Hapus</button>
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
