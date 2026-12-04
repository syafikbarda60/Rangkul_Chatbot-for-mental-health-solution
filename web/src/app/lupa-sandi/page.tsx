"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { btn, Field, input } from "@/components/ui";

// ponytail: mock flow; the backend sends the 6-digit code by email and verifies it.
export default function LupaSandi() {
  const [step, setStep] = useState<"email" | "kode" | "selesai">("email");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  function reset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!/^\d{6}$/.test(String(f.get("otp")))) return setError("Kode terdiri dari 6 angka.");
    if (String(f.get("password")).length < 8) return setError("Kata sandi baru minimal 8 karakter.");
    setStep("selesai");
  }

  return (
    <AuthFrame
      title={step === "selesai" ? "Kata sandi diperbarui" : "Lupa kata sandi"}
      lead={step === "email" ? "Kami kirim kode 6 angka ke emailmu." : step === "kode" ? `Kode dikirim ke ${email}. Berlaku 10 menit.` : "Silakan masuk dengan kata sandi baru."}
      aside={<p className="font-display text-4xl font-bold leading-tight">Tenang, tugas dan ceritamu tetap aman.</p>}
    >
      {step === "email" && (
        <form onSubmit={(e) => { e.preventDefault(); setStep("kode"); }} className="space-y-4">
          <Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} autoComplete="email" /></Field>
          <button className={`${btn.primary} w-full py-3`}>Kirim kode</button>
        </form>
      )}
      {step === "kode" && (
        <form onSubmit={reset} className="space-y-4">
          <Field label="Kode verifikasi"><input name="otp" inputMode="numeric" maxLength={6} required className={`${input} tracking-[0.4em]`} autoComplete="one-time-code" /></Field>
          <Field label="Kata sandi baru"><input name="password" type="password" required autoComplete="new-password" className={input} /></Field>
          {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
          <button className={`${btn.primary} w-full py-3`}>Simpan kata sandi</button>
          <button type="button" onClick={() => setStep("email")} className={btn.quiet}>Ganti email</button>
        </form>
      )}
      {step === "selesai" && <Link href="/masuk" className={`${btn.primary} w-full py-3`}>Ke halaman masuk</Link>}
      {step !== "selesai" && <p className="mt-6 text-sm text-ink-soft">Ingat kata sandimu? <Link href="/masuk" className="font-semibold text-pen hover:underline">Masuk</Link></p>}
    </AuthFrame>
  );
}
