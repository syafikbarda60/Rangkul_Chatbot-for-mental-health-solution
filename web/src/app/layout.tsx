import type { Metadata, Viewport } from "next";
import { Rethink_Sans, Yellowtail } from "next/font/google";
import { Scrollbar } from "@/components/Scrollbar";
import { DISCLAIMER } from "@/lib/data";
import "./globals.css";

// next/font downloads these at build time and serves them from our own domain.
// Every headline and every line you read: Rethink Sans.
const sans = Rethink_Sans({ subsets: ["latin"], variable: "--font-rethink" });
// A brush script for the few big words only (the tagline, "curhat" on the opener); too thin to read small.
const script = Yellowtail({ subsets: ["latin"], weight: "400", variable: "--font-yellowtail" });

export const metadata: Metadata = {
  // absolute URLs for the share images in src/app; set NEXT_PUBLIC_SITE_URL on deploy
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Rangkul: planner task dan teman curhat AI", template: "%s | Rangkul" },
  description:
    "Rangkul menyatukan task, kalender, jurnal, dan teman curhat AI untuk siapa saja yang minggunya sibuk. Rangkul membaca beban mingguanmu dan menawarkan pembagian waktu sebelum kamu kewalahan.",
  openGraph: {
    title: "Rangkul: planner task dan teman curhat AI",
    description: "Task, kalender, jurnal, dan teman curhat AI dalam satu web app, untuk siapa saja.",
    type: "website",
    locale: "id_ID",
  },
};

export const viewport: Viewport = { themeColor: "#e9e5de" };

// Once per browser session: the landing plays its own linked intro (data-intro, components/landing/Scene);
// any other first page gets the CSS splash below. Reduced motion skips both. It also marks a slow
// device (lib/lite) before paint, so 3D draws lighter there.
const SPLASH_ONCE = `try{var d=document.documentElement,n=navigator;if(localStorage.getItem("rk-nav")==="slim")d.dataset.nav="slim";if((n.hardwareConcurrency||8)<=4||(n.deviceMemory||8)<=4||n.connection&&n.connection.saveData)d.dataset.lite="";if(sessionStorage.getItem("rk-splash")||matchMedia("(prefers-reduced-motion: reduce)").matches)d.dataset.splashed="";else if(location.pathname==="/")d.dataset.intro="";else sessionStorage.setItem("rk-splash","1")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${sans.variable} ${script.variable}`} data-type="software" data-radius="soft" data-motion suppressHydrationWarning>
      <head>
        {/* The splash plays once per browser session; this runs before paint so a reload skips it. */}
        <script dangerouslySetInnerHTML={{ __html: SPLASH_ONCE }} />
      </head>
      <body className="min-h-dvh">
        <div className="splash" aria-hidden="true">
          <div className="splash-in grid justify-items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- painted still, shown before the app hydrates */}
            <img src="/landing/slime/stills/greet.webp" alt="" width={176} height={176} fetchPriority="high" className="splash-slime size-44" />
            {/* eslint-disable-next-line @next/next/no-img-element -- self-drawing logo, the same one that opens the landing */}
            <img src="/landing/splash/logo-intro.svg?v=2" alt="" width={56} height={56} className="mt-2 size-14" />
            <p className="mt-2 text-2xl font-medium tracking-tight">Rangkul</p>
            <p className="mt-1 font-script text-2xl text-ink-soft">Plan it. Feel it. <span className="bg-[linear-gradient(transparent_58%,var(--color-stabilo-wash)_58%)] px-0.5 text-pen">Live it.</span></p>
          </div>
          <p className="absolute inset-x-6 bottom-8 mx-auto max-w-sm text-center text-xs text-ink-soft">{DISCLAIMER}</p>
        </div>
        {children}
        <Scrollbar />
      </body>
    </html>
  );
}
