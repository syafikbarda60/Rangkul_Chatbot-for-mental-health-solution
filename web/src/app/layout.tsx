import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import "./globals.css";

// Dealt by the design kit for a software page: Mona Sans, display 500 with a slight width stretch.
// next/font downloads it at build time and serves it from our own domain.
const mona = Mona_Sans({ subsets: ["latin"], variable: "--font-mona", axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "Rangkul: planner tugas dan teman curhat AI untuk mahasiswa", template: "%s | Rangkul" },
  description:
    "Rangkul menyatukan tugas, kalender, jurnal, dan teman curhat AI untuk mahasiswa. Rangkul membaca beban mingguanmu dan menawarkan pembagian waktu sebelum kamu kewalahan.",
  openGraph: {
    title: "Rangkul: planner tugas dan teman curhat AI untuk mahasiswa",
    description: "Tugas, kalender, jurnal, dan teman curhat AI dalam satu web app untuk mahasiswa.",
    type: "website",
    locale: "id_ID",
  },
};

export const viewport: Viewport = { themeColor: "#e9e5de" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={mona.variable} data-type="software" data-radius="soft" data-motion>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
