import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

// next/font downloads these at build time and serves them from our own domain.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: { default: "Rangkul: tugas tertata, hati lega", template: "%s | Rangkul" },
  description:
    "Rangkul menyatukan tugas, kalender, jurnal, dan teman curhat AI untuk mahasiswa. AI membaca beban mingguanmu dan menanyakan kabar sebelum kamu kewalahan.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${bricolage.variable} ${figtree.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
