"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { api } from "@/lib/api";
import { startAccount } from "@/lib/store";
import type { User } from "@/lib/types";

// Bridge: OAuth callback sets the HttpOnly session cookie server-side, but the
// demo frontend guards on the localStorage store — hydrate it here, then go.
export default function OAuthSukses() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("lanjut") ?? "/dashboard";
    const dest = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
    let cancelled = false;
    (async () => {
      try {
        const { user } = await api<{ user: User & { id: string } }>("/me");
        if (cancelled) return;
        startAccount({ ...user, consentAt: user.consentAt ?? new Date().toISOString() });
        router.replace(dest);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Gagal memuat sesi.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <AuthFrame scene="day" mood="Excited" alert={!!error} title="Menghubungkan…" lead="Menyinkronkan akun Googlemu dengan Rangkul.">
      {error ? (
        <div className="space-y-4">
          <p role="alert" className="text-sm font-semibold text-redink">{error}</p>
          <Link href="/masuk" className="font-semibold text-pen hover:underline">Kembali ke Masuk</Link>
        </div>
      ) : (
        <div className="neu-inset h-24 animate-pulse rounded-2xl" aria-label="Memuat" />
      )}
    </AuthFrame>
  );
}
