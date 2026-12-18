"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthFrame, GoogleButton, nextPath, OrLine } from "@/components/AuthFrame";
import { Field, PasswordInput } from "@/components/kit";
import { api } from "@/lib/api";
import { startAccount, useRangkul } from "@/lib/store";
import type { User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Masuk() {
  const router = useRouter();
  const { user } = useRangkul();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // A failed Google sign-in comes back as /masuk?error=...; read it after mount to avoid a hydration mismatch.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("error");
    if (!q) return;
    const t = window.setTimeout(() => setError(q), 0);
    return () => window.clearTimeout(t);
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim().toLowerCase();
    const password = String(f.get("password"));
    if (pending) return;
    if (password.length < 8) return setError("Kata sandi minimal 8 karakter.");
    setPending(true);
    setError("");
    try {
      const { user: account } = await api<{ user: User & { id: string } }>("/auth/masuk", "POST", { email, password });
      startAccount(account);
      router.push(nextPath());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthFrame
      scene="dusk"
      alert={!!error}
      title="Masuk ke Rangkul"
      lead="Lanjutkan dari task dan cerita terakhirmu."
      aside={
        <>
          <p className="font-display text-3xl font-medium leading-tight">Satu tempat untuk task, jadwal, dan perasaanmu.</p>
          <p className="mt-4 max-w-sm text-ink-soft">Datamu hanya bisa dibaca dari akunmu sendiri.</p>
        </>
      }
    >
      <GoogleButton />
      <div className="my-5"><OrLine /></div>
      <form method="post" onSubmit={submit} onChange={() => error && setError("")} className="space-y-4">
        <Field label="Email"><Input name="email" type="email" required autoComplete="email" defaultValue={user?.email} placeholder="nama@email.com" /></Field>
        <Field label="Kata sandi"><PasswordInput name="password" required autoComplete="current-password" /></Field>
        <Link href="/lupa-sandi" className="block text-right text-sm font-semibold text-pen hover:underline">Lupa kata sandi?</Link>
        {error && <p role="alert" className="text-sm font-semibold text-redink">{error}</p>}
        <Button className="w-full" disabled={pending}>{pending ? "Sedang masuk…" : "Masuk"}</Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        Belum punya akun? <Link href="/daftar" className="font-semibold text-pen hover:underline">Daftar</Link>
      </p>
    </AuthFrame>
  );
}
