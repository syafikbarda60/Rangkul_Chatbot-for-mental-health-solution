import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { DISCLAIMER } from "@/lib/data";

export const metadata: Metadata = { title: "Syarat dan Ketentuan" };

// Public: read before signing up. A plain-language draft; have it reviewed before launch.
const UPDATED = "14 Desember 2026";

const SECTIONS: [string, string[]][] = [
  ["Tentang Rangkul", [
    "Rangkul adalah web app untuk mengatur task, kalender, dan jurnal, dilengkapi teman curhat berbasis AI. Rangkul terbuka untuk siapa saja: pelajar, mahasiswa, maupun umum.",
    "Dengan membuat akun atau memakai Rangkul, kamu menyetujui syarat ini. Kalau tidak setuju, mohon jangan memakai layanan ini.",
  ]],
  ["Bukan layanan darurat atau medis", [
    "Rangkul bukan pengganti psikolog, psikiater, dokter, atau layanan darurat. Balasan AI bukan diagnosis, terapi, maupun nasihat medis.",
    "Kalau kamu atau orang lain dalam bahaya, segera hubungi 112 atau layanan di halaman Bantuan darurat. Rangkul akan menghentikan percakapan dan menampilkan nomor bantuan saat mendeteksi tanda bahaya.",
  ]],
  ["Akun", [
    "Kamu bertanggung jawab menjaga kerahasiaan kata sandimu dan semua aktivitas di akunmu. Gunakan data yang benar saat mendaftar.",
    "Pengguna di bawah 17 tahun sebaiknya memakai Rangkul dengan sepengetahuan orang tua atau wali.",
  ]],
  ["Datamu", [
    "Isi curhat dan jurnal adalah milikmu. Isi curhat dienkripsi saat disimpan, dan datamu hanya bisa dibaca dari akunmu sendiri.",
    "Untuk membuat balasan, pesan curhat, riwayat sesi, dan ringkasan task dapat dikirim ke penyedia AI. Jurnal hanya dibagikan saat kamu memilihnya.",
    "Kamu bisa menghapus sesi curhat, jurnal, atau seluruh akun kapan saja dari halaman Profil. Data yang dihapus tidak dapat dikembalikan.",
  ]],
  ["Penggunaan yang wajar", [
    "Jangan memakai Rangkul untuk melanggar hukum, mengganggu atau merugikan orang lain, mencoba membobol sistem, atau mengirim konten yang melecehkan.",
    "Kami dapat membatasi atau menutup akun yang melanggar syarat ini.",
  ]],
  ["Konsultasi dengan tenaga profesional", [
    "Rangkul membantu menghubungkanmu dengan psikolog atau konselor. Layanan konsultasi diberikan oleh tenaga profesional tersebut, dan tanggung jawab atas layanannya ada pada mereka.",
  ]],
  ["Ketersediaan layanan", [
    "Kami berusaha menjaga Rangkul tetap berjalan dan datamu tetap aman, tetapi layanan dapat berubah, terhenti sementara, atau mengalami gangguan. Rangkul disediakan apa adanya.",
  ]],
  ["Perubahan syarat", [
    "Syarat ini dapat diperbarui. Perubahan penting akan diberitahukan di dalam aplikasi, dan tanggal di atas akan ikut berubah.",
  ]],
];

export default function Syarat() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-6 sm:px-8">
      <Logo />
      <h1 className="mt-10 text-3xl font-medium">Syarat dan Ketentuan</h1>
      <p className="mt-2 text-sm text-ink-soft">Terakhir diperbarui {UPDATED}</p>
      <p className="mt-4 text-lg text-ink-soft">Ringkasnya: datamu milikmu, Rangkul bukan layanan darurat, dan gunakan Rangkul dengan baik.</p>
      <ol className="mt-8 space-y-8">
        {SECTIONS.map(([title, paragraphs], i) => (
          <li key={title}>
            <h2 className="text-lg font-medium"><span className="mr-2 font-serif text-pen">{i + 1}.</span>{title}</h2>
            <div className="mt-2 space-y-2 leading-relaxed text-ink-soft">{paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
          </li>
        ))}
      </ol>
      <p className="mt-10 rounded-xl bg-stabilo/40 px-4 py-3 text-sm">{DISCLAIMER}</p>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
        <Link href="/daftar" className="text-pen hover:underline">Buat akun</Link>
        <Link href="/bantuan" className="text-redink hover:underline">Bantuan darurat</Link>
        <Link href="/" className="text-ink-soft hover:underline">Kembali ke Rangkul</Link>
      </div>
    </div>
  );
}
