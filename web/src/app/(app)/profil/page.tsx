"use client";
import { useRouter } from "next/navigation";
import { isLite, setLite } from "@/lib/lite";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Field, PageHeader, panel } from "@/components/kit";
import { fmtDayLong } from "@/lib/format";
import { act, resetAll, useRangkul } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Profil() {
  const router = useRouter();
  const { user, sessions, journals, tasks, courses, autoPlan } = useRangkul();
  const [saved, setSaved] = useState(false);
  const [perm, setPerm] = useState<NotificationPermission | "none">("default");
  // Read once on mount: the browser's permission lives outside React.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPerm(typeof Notification === "undefined" ? "none" : Notification.permission), []);
  const askNotify = async () => setPerm(await Notification.requestPermission());
  const [lite, setLiteOn] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read once: html[data-lite] is set by the head script
  useEffect(() => setLiteOn(isLite()), []);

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
      <PageHeader title="Profil dan privasi" actions={<Button variant="outline" onClick={logout}><Icon name="logout" size={18} /> Keluar</Button>} />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${panel} p-6`}>
          <h2 className="text-base font-medium">Data diri</h2>
          <form onSubmit={save} onChange={() => setSaved(false)} className="mt-4 space-y-4">
            <Field label="Nama panggilan"><Input name="name" required defaultValue={user?.name} /></Field>
            <Field label="Email"><Input value={user?.email ?? ""} disabled /></Field>
            <Field label="Kampus"><Input name="campus" defaultValue={user?.campus} /></Field>
            <div className="flex items-center gap-3">
              <Button>Simpan</Button>
              {saved && <span role="status" className="text-sm font-semibold text-mint-deep">Tersimpan.</span>}
            </div>
          </form>
          {user?.consentAt && <p className="mt-5 text-sm text-ink-soft">Persetujuan penggunaan data diberikan {fmtDayLong(user.consentAt)}.</p>}
        </section>

        <section className={`${panel} p-6`}>
          <h2 className="text-base font-medium">Mata kuliah</h2>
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
          <h2 className="text-base font-medium">Pengingat dan otomatisasi</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl neu-inset-sm p-4">
              <p className="font-semibold">Notifikasi perangkat</p>
              <p className="text-sm text-ink-soft">Check-in kondisi, tenggat, dan jadwal muncul sebagai notifikasi selama Rangkul terbuka.</p>
              {perm === "granted" ? <p className="mt-3 text-sm font-semibold text-mint-deep">Aktif.</p>
                : perm === "denied" ? <p className="mt-3 text-sm text-ink-soft">Diblokir browser. Izinkan dari pengaturan situs.</p>
                : perm === "none" ? <p className="mt-3 text-sm text-ink-soft">Browser ini tidak mendukung notifikasi.</p>
                : <Button onClick={askNotify} variant="outline" className="mt-3">Aktifkan notifikasi</Button>}
            </div>
            <div className="rounded-2xl neu-inset-sm p-4">
              <p className="font-semibold">Penjadwalan otomatis</p>
              <p className="text-sm text-ink-soft">Rangkul menaruh blok belajar 90 menit untuk tugas terbuka, dan menjadwalkan ulang yang terlewat.</p>
              <Button onClick={() => act((s) => { s.autoPlan = !s.autoPlan; })} aria-pressed={autoPlan} variant={autoPlan ? "default" : "outline"} className="mt-3">
                {autoPlan ? "Aktif" : "Nonaktif"}
              </Button>
            </div>
            <div className="rounded-2xl neu-inset-sm p-4">
              <p className="font-semibold">Mode ringan</p>
              <p className="text-sm text-ink-soft">Untuk HP atau laptop yang lambat: animasi 3D diganti gambar dan efek blur dimatikan. Menyala sendiri di perangkat yang lemah.</p>
              <Button onClick={() => setLite(!lite)} aria-pressed={lite} variant={lite ? "default" : "outline"} className="mt-3">
                {lite ? "Aktif" : "Nonaktif"}
              </Button>
            </div>
          </div>
        </section>

        <section className={`${panel} p-6 lg:col-span-2`}>
          <h2 className="text-base font-medium">Kendali data</h2>
          <p className="mt-1 max-w-2xl text-ink-soft">Isi curhat dan jurnal dienkripsi dan hanya bisa dibaca dari akunmu. Kamu bisa menghapusnya kapan saja.</p>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl neu-inset-sm p-4">
              <p className="font-semibold">Percakapan curhat</p>
              <p className="text-sm text-ink-soft">{sessions.length} sesi tersimpan</p>
              <Button onClick={() => wipe("sessions")} disabled={!sessions.length} variant="outline" className="mt-3">Hapus semua</Button>
            </div>
            <div className="rounded-2xl neu-inset-sm p-4">
              <p className="font-semibold">Jurnal</p>
              <p className="text-sm text-ink-soft">{journals.length} catatan tersimpan</p>
              <Button onClick={() => wipe("journals")} disabled={!journals.length} variant="outline" className="mt-3">Hapus semua</Button>
            </div>
            <div className="rounded-2xl bg-redink-wash p-4">
              <p className="font-semibold text-redink">Hapus akun</p>
              <p className="text-sm text-ink/75">Akun, tugas, jurnal, dan curhat dihapus permanen.</p>
              <Button variant="destructive" onClick={deleteAccount} className="mt-3 py-2">Hapus akun</Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
