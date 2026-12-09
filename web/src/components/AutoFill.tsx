"use client";
import { Suggest } from "@/components/ui/suggest";
import { cheer } from "@/components/Pop";
import { SUBJECT_IDEAS } from "@/lib/data";
import { useState } from "react";
import { Icon } from "./Icon";
import { addTaskDraft, PRIORITY_LABEL } from "./TaskForm";

import { api } from "@/lib/api";
import type { TaskDraft } from "@/lib/autofill";
import { toLocalInput } from "@/lib/format";
import { act, uid, type State } from "@/lib/store";
import type { Priority } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";

const EXAMPLE = `PR Matematika: latihan halaman 45 nomor 1-10, dikumpulkan Jumat pukul 07.00.

Presentasi kelompok Bahasa Inggris tentang lingkungan dikumpulkan besok jam 21.00`;

/** Paste an announcement, review what was read, then save. Nothing is stored before "Simpan". */
export function AutoFill({ courses, onDone }: { courses: State["courses"]; onDone: () => void }) {
  const [text, setText] = useState("");
  const [drafts, setDrafts] = useState<(TaskDraft & { keep: boolean })[] | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");

  async function read() {
    setReading(true);
    setError("");
    try {
      const { drafts } = await api<{ drafts: TaskDraft[] }>("/tasks/autofill", "POST", { text, courses: courses.map((c) => c.name) });
      if (drafts.length) setDrafts(drafts.map((d) => ({ ...d, keep: true })));
      else setError("Tidak ada tugas yang terbaca dari pengumuman ini.");
    } catch (e) { setError((e as Error).message); }
    finally {
      setReading(false);
    }
  }

  const edit = (i: number, patch: Partial<TaskDraft & { keep: boolean }>) =>
    setDrafts((ds) => ds!.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  function save() {
    const fallback = new Date(Date.now() + 3 * 864e5).toISOString();
    const kept = drafts!.filter((x) => x.keep && x.title.trim());
    act((s) => {
      for (const d of kept) {
        addTaskDraft(s, { ...d, title: d.title.trim(), deadline: d.deadline ?? fallback }, uid());
      }
    });
    onDone();
    if (kept.length) cheer(`${kept.length} tugas ditambahkan!`, "Semuanya sudah masuk ke board. Satu per satu, ya.", "excited");
  }

  if (!drafts) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-soft">Tempel teks pengumuman dari guru, dosen, LMS, atau grup kelas. Pisahkan beberapa tugas dengan baris kosong.</p>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} maxLength={4000} placeholder={EXAMPLE} aria-label="Teks pengumuman" />
        {error && <p role="alert" className="text-sm text-redink">{error}</p>}
        <div className="flex flex-wrap justify-between gap-2">
          <Button type="button" onClick={() => setText(EXAMPLE)} variant="ghost" size="sm">Pakai contoh</Button>
          <Button onClick={read} disabled={text.trim().length < 5 || reading}>
            <Icon name="spark" size={18} /> {reading ? "Membaca..." : "Ubah jadi tugas"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">Periksa hasil bacaan Rangkul. Ubah yang kurang tepat, lalu simpan.</p>
      {drafts.map((d, i) => (
        <fieldset key={i} className={`space-y-3 rounded-2xl p-4 transition-opacity ${d.keep ? "neu-raised-sm" : "neu-inset-sm opacity-60"}`}>
          <label className="flex items-center gap-2.5 text-sm font-medium">
            <Checkbox checked={d.keep} onCheckedChange={(v) => edit(i, { keep: v === true })} />
            Simpan tugas ini
          </label>
          <Input value={d.title} onChange={(e) => edit(i, { title: e.target.value })} aria-label="Judul tugas" />
          <div className="grid gap-3 sm:grid-cols-3">
            <Suggest value={d.courseName ?? ""} onValue={(v) => edit(i, { courseName: v })} placeholder="Pelajaran" aria-label="Pelajaran" options={[...new Set([...courses.map((c) => c.name), ...SUBJECT_IDEAS])]} />
            <Input
              type="datetime-local"
              value={d.deadline ? toLocalInput(d.deadline) : ""}
              onChange={(e) => edit(i, { deadline: e.target.value ? new Date(e.target.value).toISOString() : null })}
             
              aria-label="Tenggat"
            />
            <NativeSelect value={d.priority} onChange={(e) => edit(i, { priority: e.target.value as Priority })} aria-label="Prioritas">
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
          </div>
          {!d.deadline && <p className="text-xs font-semibold text-redink">Tenggat tidak terbaca. Isi manual, atau akan diset 3 hari lagi.</p>}
        </fieldset>
      ))}
      <div className="flex justify-between gap-2">
        <Button onClick={() => setDrafts(null)} variant="outline">Ubah teks</Button>
        <Button onClick={save} disabled={!drafts.some((d) => d.keep)}>
          Simpan {drafts.filter((d) => d.keep).length} tugas
        </Button>
      </div>
    </div>
  );
}
