"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame, GoogleButton, OrLine } from "@/components/AuthFrame";
import { Icon } from "@/components/Icon";
import { Field, PasswordInput } from "@/components/kit";
import { api } from "@/lib/api";
import { startAccount } from "@/lib/store";
import { STATUS_LABEL } from "@/lib/data";
import { passwordStrength } from "@/lib/strength";
import type { User, UserStatus } from "@/lib/types";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Draft = { name: string; email: string; campus: string; status: UserStatus; password: string };

export default function Daftar() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [agree, setAgree] = useState({ ai: false, emergency: false, terms: false });
  const [pw, setPw] = useState("");
  const strength = passwordStrength(pw);

  function next(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (pw.length < 8) return setError("Kata sandi minimal 8 karakter.");
    setError("");
    setDraft({ name: String(f.get("name")).trim(), email: String(f.get("email")).trim().toLowerCase(), campus: String(f.get("campus")).trim(), status: f.get("status") as UserStatus, password: pw });
  }

  async function create() {
    if (!draft || pending || !agree.ai || !agree.emergency || !agree.terms) return;
    setPending(true);
    setError("");
    try {
      const { user } = await api<{ user: User & { id: string } }>("/auth/daftar", "POST", { ...draft, consent: true });
      startAccount({ ...user, status: draft.status });
      router.push("/dashboard");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  const aside = (
    <>
      <p className="font-display text-3xl font-medium leading-tight">Rangkul membaca bebanmu, bukan menilaimu.</p>
      <p className="mt-4 max-w-sm text-ink-soft">Tidak ada skor produktivitas. Hanya gambaran minggu ini dan tawaran bantuan saat kamu butuh.</p>
    </>
  );

  if (draft) {
    return (
      <AuthFrame wide scene="day" mood="Thinking" title="Sebelum mulai" lead="Baca dulu bagaimana Rangkul memakai datamu." aside={aside}>
        <ul className="grid gap-3 text-[0.9rem] sm:grid-cols-3 sm:gap-5">
          <li className="flex gap-3 sm:flex-col sm:gap-2"><Icon name="lock" className="mt-0.5 shrink-0 text-pen" /><span>Isi curhat dan jurnal dienkripsi saat disimpan, dan semua datamu hanya bisa dibuka dari akunmu.</span></li>
          <li className="flex gap-3 sm:flex-col sm:gap-2"><Icon name="spark" className="mt-0.5 shrink-0 text-pen" /><span>Untuk membalas, Rangkul dapat mengirim pesan, riwayat sesi, dan ringkasan task ke penyedia AI. Jurnal hanya dibagikan saat kamu memilihnya.</span></li>
          <li className="flex gap-3 sm:flex-col sm:gap-2"><Icon name="trash" className="mt-0.5 shrink-0 text-pen" /><span>Kamu bisa menghapus sesi curhat, jurnal, atau seluruh akun kapan saja dari halaman Profil.</span></li>
        </ul>
        <div className="mt-5 space-y-3 rounded-2xl neu-raised-sm p-4">
          <label className="flex gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-pen" checked={agree.ai} onChange={(e) => setAgree({ ...agree, ai: e.target.checked })} />
            Aku paham pesanku diproses oleh penyedia AI untuk menghasilkan balasan.
          </label>
          <label className="flex gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-pen" checked={agree.emergency} onChange={(e) => setAgree({ ...agree, emergency: e.target.checked })} />
            Aku paham Rangkul bukan layanan darurat dan bukan aplikasi tenaga profesional, melainkan jembatan penghubung ke psikolog, konselor, atau dokter.
          </label>
          <label className="flex gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-pen" checked={agree.terms} onChange={(e) => setAgree({ ...agree, terms: e.target.checked })} />
            <span>Aku sudah membaca dan menyetujui <Link href="/syarat" target="_blank" className="font-semibold text-pen hover:underline">Syarat dan Ketentuan</Link> Rangkul.</span>
          </label>
        </div>
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-redink">{error}</p>}
        <div className="mt-5 flex gap-3">
          <Button onClick={() => setDraft(null)} disabled={pending} variant="outline">Kembali</Button>
          <Button onClick={create} disabled={pending || !agree.ai || !agree.emergency || !agree.terms} className="flex-1">{pending ? "Membuat akun…" : "Setuju dan buat akun"}</Button>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame wide alert={!!error} scene="day" mood="Excited" title="Buat akun Rangkul" lead="Gratis untuk siapa saja yang ingin minggunya lebih tertata." aside={aside}>
      <GoogleButton label="Daftar dengan Google" />
      <div className="my-5"><OrLine /></div>
      <form method="post" onSubmit={next} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama panggilan"><Input name="name" required autoComplete="nickname" placeholder="Dina" /></Field>
          <Field label="Email"><Input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-[11rem_1fr]">
          <Field label="Kamu seorang">
            <NativeSelect name="status" defaultValue="umum" className="w-full">
              {(Object.keys(STATUS_LABEL) as UserStatus[]).map((k) => <NativeSelectOption key={k} value={k}>{STATUS_LABEL[k]}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <Field label="Kampus atau instansi (opsional)">
            <Input name="campus" autoComplete="organization" />
          </Field>
        </div>
        <Field label="Kata sandi">
          <PasswordInput name="password" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-describedby="kekuatan-sandi" />
          {/* Strength: three bars and a word, live as you type */}
          <div id="kekuatan-sandi" aria-live="polite" className="mt-2 flex items-center gap-3">
            <span className="grid flex-1 grid-cols-3 gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`h-1.5 rounded-full transition-colors duration-200 ${pw && strength.score >= n ? ["", "bg-redink", "bg-[#c77a12]", "bg-mint-deep"][strength.score] : "bg-line"}`} />
              ))}
            </span>
            <span className={`w-24 text-right text-xs font-semibold ${!pw ? "text-ink-soft" : ["text-redink", "text-redink", "text-[#9a5d0a]", "text-mint-deep"][strength.score]}`}>
              {pw ? strength.label : "Min. 8 karakter"}
            </span>
          </div>
        </Field>
        {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-sm text-ink-soft">Sudah punya akun? <Link href="/masuk" className="font-semibold text-pen hover:underline">Masuk</Link></p>
          <Button className="max-sm:w-full sm:px-8">Lanjut</Button>
        </div>
      </form>
    </AuthFrame>
  );
}
