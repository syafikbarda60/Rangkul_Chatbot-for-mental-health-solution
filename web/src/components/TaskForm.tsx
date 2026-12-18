"use client";
import { Suggest } from "@/components/ui/suggest";
import { ask, cheer } from "@/components/Pop";
import { SUBJECT_IDEAS } from "@/lib/data";
import { useState } from "react";
import { Field } from "./kit";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { act, uid, type State } from "@/lib/store";
import { STATUS_LABEL } from "@/lib/task-status";
import type { Difficulty, Priority, Task, TaskDraft, TaskStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

const PALETTE = ["#3346d3", "#1f6e4c", "#b0548a", "#c77a12", "#0f7b8a", "#7b4fd0", "#a2452f"];
export { STATUS_LABEL };
export const PRIORITY_LABEL: Record<Priority, string> = { tinggi: "Tinggi", sedang: "Sedang", rendah: "Rendah" };

export const MAX_COURSES = 30;
export const MAX_COURSE_NAME = 60;

/** Finds a course by name (case-insensitive) or creates it with the next palette color. Empty -> null (tanpa topik). */
export function courseIdFor(s: State, name: string): string | null {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, MAX_COURSE_NAME);
  if (!clean) return null;
  const found = s.courses.find((c) => c.name.toLowerCase() === clean.toLowerCase());
  if (found) return found.id;
  // Cap rows per user: fall back to null instead of spamming courses on typos.
  if (s.courses.length >= MAX_COURSES) return null;
  const c = { id: uid(), name: clean, color: PALETTE[s.courses.length % PALETTE.length] };
  s.courses.push(c);
  return c.id;
}

export function addTaskDraft(s: State, draft: TaskDraft, id: string, createdAt = new Date().toISOString()) {
  if (!draft.deadline || !Number.isFinite(Date.parse(draft.deadline)) || !draft.title.trim() || s.tasks.some((task) => task.id === id)) return;
  s.tasks.push({
    id, title: draft.title, deadline: draft.deadline, description: draft.description,
    difficulty: draft.difficulty, estimateMinutes: draft.estimateMinutes, priority: draft.priority,
    courseId: courseIdFor(s, draft.courseName ?? ""), status: "todo", source: "ai", createdAt,
  });
}

export function TaskForm({ task, courses, onDone }: { task?: Task; courses: State["courses"]; onDone: () => void }) {
  const [error, setError] = useState("");
  const [tomorrow] = useState(() => {
    const d = new Date(Date.now() + 864e5);
    d.setHours(23, 59, 0, 0);
    return d;
  });

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!f.get("deadline")) { setError("Pilih tenggatnya dulu."); return; }
    const deadline = new Date(String(f.get("deadline")));
    const targetInput = String(f.get("targetAt") ?? "");
    const targetAt = targetInput ? new Date(targetInput) : undefined;
    if (targetAt && +targetAt >= +deadline) {
      setError("Target selesai pribadi harus lebih awal dari tenggat pengumpulan.");
      return;
    }
    act((s) => {
      const data = {
        title: String(f.get("title")).trim(),
        courseId: courseIdFor(s, String(f.get("course"))),
        priority: f.get("priority") as Priority,
        status: f.get("status") as TaskStatus,
        deadline: deadline.toISOString(),
        targetAt: targetAt?.toISOString(),
        difficulty: (f.get("difficulty") || undefined) as Difficulty | undefined,
        estimateMinutes: Number(f.get("estimateMinutes")) || undefined,
        description: String(f.get("description")).trim() || undefined,
      };
      const existing = task && s.tasks.find((t) => t.id === task.id);
      if (existing) Object.assign(existing, data);
      else s.tasks.push({ ...data, id: uid(), source: "manual", createdAt: new Date().toISOString() });
    });
    onDone();
    if (task) cheer("Task diperbarui", "Perubahannya sudah tersimpan.", "nod");
    else cheer("Task tercatat!", "Aku bantu ingatkan sebelum tenggatnya, ya.", "happy");
  }

  async function remove() {
    if (!task || !(await ask(`Hapus task "${task.title}"?`, "Blok belajar untuk task ini juga ikut terhapus."))) return;
    act((s) => {
      s.tasks = s.tasks.filter((t) => t.id !== task.id);
      s.blocks = s.blocks.filter((b) => b.taskId !== task.id);
    });
    onDone();
  }

  return (
    <form method="post" onSubmit={save} className="space-y-4">
      <Field label="Judul task"><Input name="title" required maxLength={120} defaultValue={task?.title} placeholder="PR Matematika halaman 45" /></Field>
      <Field label="Topik" hint="Misalnya pelajaran, proyek kerja, organisasi, atau urusan pribadi. Ketik nama baru untuk menambah.">
        <Suggest name="course" maxLength={60} defaultValue={courses.find((c) => c.id === task?.courseId)?.name} placeholder="Matematika, Organisasi… (boleh kosong)" options={[...new Set([...courses.map((c) => c.name), ...SUBJECT_IDEAS])]} />
      </Field>
      {/* Two columns from here on, each pair the same kind of field, so the window stays even */}
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 sm:col-span-1"><Field label="Tenggat"><DateTimePicker name="deadline" aria-label="Tenggat" defaultValue={task?.deadline ?? tomorrow.toISOString()} /></Field></div>
        <div className="col-span-2 sm:col-span-1"><Field label="Target selesai pribadi"><DateTimePicker name="targetAt" aria-label="Target selesai pribadi" optional placeholder="Opsional" defaultValue={task?.targetAt} /></Field></div>
        <Field label="Prioritas">
          <NativeSelect name="priority" defaultValue={task?.priority ?? "sedang"}>
            {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Status">
          <NativeSelect name="status" defaultValue={task?.status ?? "todo"}>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </NativeSelect>
        </Field>
        <Field label="Kesulitan">
          <NativeSelect name="difficulty" defaultValue={task?.difficulty ?? ""}>
            <option value="">Opsional</option>
            <option value="ringan">Ringan</option>
            <option value="sedang">Sedang</option>
            <option value="berat">Berat</option>
          </NativeSelect>
        </Field>
        <Field label="Perkiraan (menit)"><Input type="number" name="estimateMinutes" min={15} max={480} defaultValue={task?.estimateMinutes} placeholder="Opsional" /></Field>
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
      <Field label="Catatan"><Textarea name="description" rows={3} defaultValue={task?.description} placeholder="Format, tempat pengumpulan, anggota kelompok..." /></Field>
      <div className="flex flex-wrap justify-between gap-2 pt-2">
        {task ? <Button variant="ghost" size="sm" type="button" onClick={remove} className="text-redink hover:bg-redink-wash hover:text-redink">Hapus task</Button> : <span />}
        <div className="flex gap-2">
          <Button variant="outline" type="button" onClick={onDone}>Batal</Button>
          <Button>{task ? "Simpan perubahan" : "Tambah task"}</Button>
        </div>
      </div>
    </form>
  );
}
