import Link from "next/link";
import type { Metadata } from "next";
import { CrisisCard } from "@/components/CrisisCard";
import { Logo } from "@/components/Logo";
import { NearbyHelp } from "@/components/NearbyHelp";
import { DISCLAIMER } from "@/lib/data";

export const metadata: Metadata = { title: "Bantuan darurat" };

// Public on purpose: someone in crisis should not need an account to see these numbers.
export default function Bantuan() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-6 sm:px-8">
      <Logo />
      <h1 className="mt-10 text-3xl font-medium">Bantuan darurat</h1>
      <p className="mt-3 text-lg text-ink-soft">
        Kalau kamu sedang berpikir untuk menyakiti diri atau merasa tidak aman, hubungi salah satu layanan ini sekarang. Semuanya gratis.
      </p>
      <div className="mt-6 space-y-5"><CrisisCard /><NearbyHelp /></div>
      <div className="mt-10 space-y-3 text-ink-soft">
        <h2 className="text-base font-medium text-ink">Sambil menunggu tersambung</h2>
        <p>Pindah ke tempat yang aman dan ada orang lain di dekatmu. Jauhkan benda yang bisa melukai.</p>
        <p>Coba napas 4-7-8: tarik napas 4 hitungan, tahan 7, buang perlahan 8. Ulangi beberapa kali.</p>
        <p>Kabari satu orang yang kamu percaya: teman, keluarga, guru, atau rekan kerja.</p>
      </div>
      <p className="mt-10 rounded-xl bg-stabilo/40 px-4 py-3 text-sm">{DISCLAIMER}</p>
      <Link href="/" className="mt-6 inline-block text-sm font-semibold text-pen hover:underline">Kembali ke Rangkul</Link>
    </div>
  );
}
