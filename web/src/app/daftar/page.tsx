"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { Icon } from "@/components/Icon";
import { Field } from "@/components/kit";
import { act, resetAll } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Draft = { name: string; email: string; campus: string };

export default function Daftar() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [agree, setAgree] = useState({ ai: false, emergency: false });

  function next(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const pw = String(f.get("password"));
    if (pw.length < 8) return setError("Kata sandi minimal 8 karakter.");
    if (pw !== f.get("confirm")) return setError("Konfirmasi kata sandi belum sama.");
    setError("");
    setDraft({ name: String(f.get("name")).trim(), email: String(f.get("email")).trim().toLowerCase(), campus: String(f.get("campus")).trim() });
  }

  function create() {
    if (!draft) return;
    resetAll(); // a new account starts from fresh demo data
    act((s) => { s.user = { ...draft, consentAt: new Date().toISOString() }; });
    router.push("/dashboard");
  }

  const aside = (
    <>
      <p className="font-display text-3xl font-medium leading-tight">Rangkul membaca bebanmu, bukan menilaimu.</p>
      <p className="mt-4 max-w-sm text-ink-soft">Tidak ada skor produktivitas. Hanya gambaran minggu ini dan tawaran bantuan saat kamu butuh.</p>
    </>
  );

  if (draft) {
    return (
      <AuthFrame title="Sebelum mulai" lead="Baca dulu bagaimana Rangkul memakai datamu." aside={aside}>
        <ul className="space-y-4 text-[0.95rem]">
          <li className="flex gap-3"><Icon name="lock" className="mt-0.5 shrink-0 text-pen" /><span>Isi curhat, jurnal, dan ringkasan sesi dienkripsi dan hanya bisa dibaca dari akunmu.</span></li>
          <li className="flex gap-3"><Icon name="spark" className="mt-0.5 shrink-0 text-pen" /><span>Untuk membalas, Rangkul mengirim pesanmu beserta ringkasan tugas dan jurnal terakhir ke penyedia model AI. Penyedia ini tidak memakai datamu untuk melatih model.</span></li>
          <li className="flex gap-3"><Icon name="trash" className="mt-0.5 shrink-0 text-pen" /><span>Kamu bisa menghapus sesi curhat, jurnal, atau seluruh akun kapan saja dari halaman Profil.</span></li>
        </ul>
        <div className="mt-6 space-y-3 rounded-2xl neu-raised-sm p-5">
          <label className="flex gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-pen" checked={agree.ai} onChange={(e) => setAgree({ ...agree, ai: e.target.checked })} />
            Aku paham pesanku diproses oleh penyedia AI untuk menghasilkan balasan.
          </label>
          <label className="flex gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-pen" checked={agree.emergency} onChange={(e) => setAgree({ ...agree, emergency: e.target.checked })} />
            Aku paham Rangkul bukan layanan darurat dan bukan aplikasi tenaga profesional, melainkan jembatan penghubung ke psikolog, konselor, atau dokter.
          </label>
        </div>
        <div className="mt-6 flex gap-3">
          <Button onClick={() => setDraft(null)} variant="outline">Kembali</Button>
          <Button onClick={create} disabled={!agree.ai || !agree.emergency} className="flex-1">Setuju dan buat akun</Button>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame title="Buat akun Rangkul" lead="Gratis untuk mahasiswa aktif." aside={aside}>
      <form onSubmit={next} className="space-y-4">
        <Field label="Nama panggilan"><Input name="name" required autoComplete="nickname" placeholder="Dina" /></Field>
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="nama@kampus.ac.id" /></Field>
        <Field label="Kampus" hint="Opsional. Membantu kami menampilkan layanan konseling yang relevan.">
          <Input name="campus" autoComplete="organization" placeholder="Politeknik Negeri Semarang" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kata sandi"><Input name="password" type="password" required minLength={8} autoComplete="new-password" /></Field>
          <Field label="Ulangi kata sandi"><Input name="confirm" type="password" required autoComplete="new-password" /></Field>
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
        <Button className="w-full">Lanjut</Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        Sudah punya akun? <Link href="/masuk" className="font-semibold text-pen hover:underline">Masuk</Link>
      </p>
    </AuthFrame>
  );
}
