"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthFrame, nextPath } from "@/components/AuthFrame";
import { Field, PasswordInput } from "@/components/kit";
import { act, useRangkul } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Masuk() {
  const router = useRouter();
  const { user } = useRangkul();
  const [error, setError] = useState("");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim().toLowerCase();
    if (String(f.get("password")).length < 8) return setError("Kata sandi minimal 8 karakter.");
    // ponytail: mock login accepts any valid pair; Auth.js / Better Auth checks the hash later.
    act((s) => {
      s.user = s.user?.email === email ? s.user : { name: email.split("@")[0].replace(/[._\d]+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase()) || "Teman", email, consentAt: new Date().toISOString() };
    });
    router.push(nextPath());
  }

  return (
    <AuthFrame
      scene="dusk"
      alert={!!error}
      title="Masuk ke Rangkul"
      lead="Lanjutkan dari tugas dan cerita terakhirmu."
      aside={
        <>
          <p className="font-display text-3xl font-medium leading-tight">Satu tempat untuk tugas, jadwal, dan perasaanmu.</p>
          <p className="mt-4 max-w-sm text-ink-soft">Datamu hanya bisa dibaca dari akunmu sendiri.</p>
        </>
      }
    >
      <form onSubmit={submit} onChange={() => error && setError("")} className="space-y-4">
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" defaultValue={user?.email} placeholder="nama@kampus.ac.id" /></Field>
        <Field label="Kata sandi"><PasswordInput name="password" required autoComplete="current-password" /></Field>
        <Link href="/lupa-sandi" className="block text-right text-sm font-semibold text-pen hover:underline">Lupa kata sandi?</Link>
        {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
        <Button className="w-full">Masuk</Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        Belum punya akun? <Link href="/daftar" className="font-semibold text-pen hover:underline">Daftar</Link>
      </p>
    </AuthFrame>
  );
}
