"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { btn, Field, input, PasswordInput } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

export default function LupaSandi() {
  const [step, setStep] = useState<"email" | "kode" | "selesai">("email");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function sendCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      await api<{ message: string }>("/auth/lupa-sandi", "POST", { email: email.trim().toLowerCase() });
      setStep("kode");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  async function reset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const code = String(f.get("otp"));
    const password = String(f.get("password"));
    if (!/^\d{6}$/.test(code)) return setError("Kode terdiri dari 6 angka.");
    if (password.length < 8) return setError("Kata sandi baru minimal 8 karakter.");
    setPending(true);
    setError("");
    try {
      await api("/auth/reset-sandi", "POST", { email, code, password });
      setStep("selesai");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthFrame
      mood="Thinking"
      title={step === "selesai" ? "Kata sandi diperbarui" : "Lupa kata sandi"}
      lead={step === "email" ? "Kami kirim kode 6 angka ke emailmu." : step === "kode" ? `Kode dikirim ke ${email}. Berlaku 10 menit.` : "Silakan masuk dengan kata sandi baru."}
      aside={<p className="font-display text-3xl font-medium leading-tight">Tenang, task dan ceritamu tetap aman.</p>}
    >
      {step === "email" && (
        <form method="post" onSubmit={sendCode} className="space-y-4">
          <Field label="Email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
          <Button className="w-full" disabled={pending}>{pending ? "Mengirim..." : "Kirim kode"}</Button>
        </form>
      )}
      {step === "kode" && (
        <form method="post" onSubmit={reset} className="space-y-4">
          <Field label="Kode verifikasi"><input name="otp" inputMode="numeric" maxLength={6} required className={`${input} tracking-[0.4em]`} autoComplete="one-time-code" /></Field>
          <Field label="Kata sandi baru"><PasswordInput name="password" required autoComplete="new-password" /></Field>
          {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
          <Button className="w-full" disabled={pending}>{pending ? "Menyimpan..." : "Simpan kata sandi"}</Button>
          <Button type="button" onClick={() => { setError(""); setStep("email"); }} variant="ghost" size="sm" disabled={pending}>Ganti email</Button>
        </form>
      )}
      {step === "selesai" && <Link href="/masuk" className={`${btn.primary} w-full py-3`}>Ke halaman masuk</Link>}
      {step !== "selesai" && <p className="mt-6 text-sm text-ink-soft">Ingat kata sandimu? <Link href="/masuk" className="font-semibold text-pen hover:underline">Masuk</Link></p>}
    </AuthFrame>
  );
}
