"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { btn, Field, input, PageHeader, panel } from "@/components/ui";
import { fmtDayLong } from "@/lib/format";
import { act, resetAll, useRangkul } from "@/lib/store";

export default function Profil() {
  const router = useRouter();
  const { user, sessions, journals, tasks, courses } = useRangkul();
  const [saved, setSaved] = useState(false);

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    act((s) => { if (s.user) Object.assign(s.user, { name: String(f.get("name")).trim(), campus: String(f.get("campus")).trim() }); });
    setSaved(true);
  }
  function wipe(what: "sessions" | "journals") {
    const label = what === "sessions" ? "semua percakapan curhat" : "semua jurnal";
    if (!confirm(`Hapus ${label}? Tindakan ini tidak bisa dibatalkan.`)) return;
    act((s) => { s[what] = []; });
  }
  function removeCourse(id: string) {
    act((s) => { s.courses = s.courses.filter((c) => c.id !== id); s.tasks.forEach((t) => { if (t.courseId === id) t.courseId = null; }); });
  }
  function deleteAccount() {
    if (prompt('Ketik "HAPUS" untuk menghapus akun beserta seluruh datanya.') !== "HAPUS") return;
    resetAll();
    router.replace("/");
  }
  function logout() {
    act((s) => { s.user = null; });
    router.replace("/masuk");
  }

  return (
    <>
      <PageHeader title="Profil dan privasi" actions={<button onClick={logout} className={btn.ghost}><Icon name="logout" size={18} /> Keluar</button>} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={`${panel} p-6`}>
          <h2 className="text-xl font-bold">Data diri</h2>
          <form onSubmit={save} onChange={() => setSaved(false)} className="mt-4 space-y-4">
            <Field label="Nama panggilan"><input name="name" required defaultValue={user?.name} className={input} /></Field>
            <Field label="Email"><input value={user?.email ?? ""} disabled className={`${input} bg-paper text-ink-soft`} /></Field>
            <Field label="Kampus"><input name="campus" defaultValue={user?.campus} className={input} /></Field>
            <div className="flex items-center gap-3">
              <button className={btn.primary}>Simpan</button>
              {saved && <span role="status" className="text-sm font-semibold text-mint-deep">Tersimpan.</span>}
            </div>
          </form>
          {user?.consentAt && <p className="mt-5 text-sm text-ink-soft">Persetujuan penggunaan data diberikan {fmtDayLong(user.consentAt)}.</p>}
        </section>

        <section className={`${panel} p-6`}>
          <h2 className="text-xl font-bold">Mata kuliah</h2>
          <p className="mt-1 text-sm text-ink-soft">Mata kuliah baru otomatis dibuat saat kamu mengetik namanya di form tugas.</p>
          <ul className="mt-4 divide-y divide-line">
            {courses.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2.5">
                <span className="size-3 rounded-full" style={{ background: c.color }} />
                <span className="flex-1 font-semibold">{c.name}</span>
                <span className="text-sm text-ink-soft">{tasks.filter((t) => t.courseId === c.id).length} tugas</span>
                <button onClick={() => removeCourse(c.id)} className="rounded-lg p-1.5 text-ink-soft hover:text-redink" aria-label={`Hapus ${c.name}`}><Icon name="trash" size={16} /></button>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${panel} p-6 lg:col-span-2`}>
          <h2 className="text-xl font-bold">Kendali data</h2>
          <p className="mt-1 max-w-2xl text-ink-soft">Isi curhat dan jurnal dienkripsi dan hanya bisa dibaca dari akunmu. Kamu bisa menghapusnya kapan saja.</p>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl bg-paper p-4">
              <p className="font-semibold">Percakapan curhat</p>
              <p className="text-sm text-ink-soft">{sessions.length} sesi tersimpan</p>
              <button onClick={() => wipe("sessions")} disabled={!sessions.length} className={`${btn.ghost} mt-3 py-2`}>Hapus semua</button>
            </div>
            <div className="rounded-2xl bg-paper p-4">
              <p className="font-semibold">Jurnal</p>
              <p className="text-sm text-ink-soft">{journals.length} catatan tersimpan</p>
              <button onClick={() => wipe("journals")} disabled={!journals.length} className={`${btn.ghost} mt-3 py-2`}>Hapus semua</button>
            </div>
            <div className="rounded-2xl bg-redink-wash p-4">
              <p className="font-semibold text-redink">Hapus akun</p>
              <p className="text-sm text-ink/75">Akun, tugas, jurnal, dan curhat dihapus permanen.</p>
              <button onClick={deleteAccount} className={`${btn.danger} mt-3 py-2`}>Hapus akun</button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
