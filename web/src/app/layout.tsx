import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Mona_Sans } from "next/font/google";
import { LogoMark } from "@/components/Logo";
import { DISCLAIMER } from "@/lib/data";
import "./globals.css";

// Dealt by the design kit for a software page: Mona Sans, display 500 with a slight width stretch.
// next/font downloads it at build time and serves it from our own domain.
const mona = Mona_Sans({ subsets: ["latin"], variable: "--font-mona", axes: ["wdth"] });
// The editorial accent: italic serif words and chapter numerals on the landing page.
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument" });

export const metadata: Metadata = {
  // absolute URLs for the share images in src/app; set NEXT_PUBLIC_SITE_URL on deploy
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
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

const SPLASH_ONCE = `try{if(sessionStorage.getItem("rk-splash"))document.documentElement.dataset.splashed="";else sessionStorage.setItem("rk-splash","1")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${mona.variable} ${serif.variable}`} data-type="software" data-radius="soft" data-motion suppressHydrationWarning>
      <head>
        {/* The splash plays once per browser session; this runs before paint so a reload skips it. */}
        <script dangerouslySetInnerHTML={{ __html: SPLASH_ONCE }} />
      </head>
      <body className="min-h-dvh">
        <div className="splash" aria-hidden="true">
          <div className="splash-in grid justify-items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- painted still, shown before the app hydrates */}
            <img src="/landing/slime/stills/greet.webp" alt="" width={176} height={176} fetchPriority="high" className="splash-slime size-44" />
            <p className="mt-2 flex items-center gap-2 text-2xl font-medium tracking-tight"><LogoMark size={30} /> Rangkul</p>
            <p className="mt-1 font-serif text-lg italic text-ink-soft">Tugas tertata, hati lega.</p>
          </div>
          <p className="absolute inset-x-6 bottom-8 mx-auto max-w-sm text-center text-xs text-ink-soft">{DISCLAIMER}</p>
        </div>
        {children}
      </body>
    </html>
  );
}
