import type { Metadata } from "next";
import Link from "next/link";
import { CrisisCard } from "@/components/CrisisCard";
import { Icon, type IconName } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { Drift, FlowVideo, ModelView, Reveal, ScrollProgress, SmoothScroll } from "@/components/landing/Motion";
import { DISCLAIMER } from "@/lib/data";
import { ChapterRail, OpeningScene, SlimeDemo, type Chapter } from "@/components/landing/Scene";
import { buttonVariants } from "@/components/ui/button";
import { WeekChart, type ChartDay } from "@/components/WeekChart";

export const metadata: Metadata = {
  other: { "page-type": "software", "site-kind": "software" },
};

const CHAPTERS: Chapter[] = [
  { id: "curhat", label: "Curhat" },
  { id: "tugas", label: "Tugas" },
  { id: "kalender", label: "Kalender" },
  { id: "jurnal", label: "Jurnal" },
  { id: "ringkasan", label: "Ringkasan" },
  { id: "cara-kerja", label: "Cara kerja" },
  { id: "keamanan", label: "Keamanan" },
];
// Kept here too: a server page cannot read a plain value exported from a "use client" module.
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
const no = (id: string) => ROMAN[CHAPTERS.findIndex((c) => c.id === id)];

// The demo week: Thursday piles up, which is exactly what Rangkul notices.
const C = { basdat: "#3346d3", stat: "#1f6e4c", web: "#b0548a", org: "#c77a12" };
const WEEK: ChartDay[] = [
  ["Sen", "8 Des", [C.stat]], ["Sel", "9 Des", []], ["Rab", "10 Des", [C.org]], ["Kam", "11 Des", [C.basdat, C.stat, C.web, C.org]],
  ["Jum", "12 Des", [C.basdat]], ["Sab", "13 Des", []], ["Min", "14 Des", []],
].map(([label, date, blocks], i) => ({ key: label as string, label: label as string, date: date as string, today: i === 0, items: (blocks as string[]).map((color) => ({ title: "Tugas", color })) }));

const M = (n: string) => `/models/${n}.glb`;
type Obj = { src: string; loop?: string[]; intro?: string; tap?: string; every?: [string, number]; tilt?: number; zoom?: number };

const FACTS: { k: string; d: string }[] = [
  { k: "7 halaman", d: "Tugas, kalender, curhat, jurnal, asesmen, konsultasi, ringkasan" },
  { k: "1 tempel", d: "Pengumuman dosen langsung jadi tugas dengan tenggat" },
  { k: "20+ ekspresi", d: "Rangkul membaca perasaan dari kata-katamu" },
  { k: "Gratis", d: "Untuk semua mahasiswa, tanpa iklan" },
];

const SAFETY: { i: IconName; t: string; d: string }[] = [
  { i: "shield", t: "Chat dijeda saat ada tanda bahaya", d: "Pesan tentang menyakiti diri tidak dijawab AI. Kamu langsung diarahkan ke hotline terverifikasi." },
  { i: "pin", t: "Terhubung ke bantuan terdekat", d: "Psikolog, puskesmas, dan rumah sakit di sekitarmu, satu ketukan dari halaman Bantuan." },
  { i: "bell", t: "Check-in yang peduli", d: "Notifikasi menanyakan kabarmu, terutama setelah hari-hari yang berat." },
  { i: "lock", t: "Data terpisah per akun", d: "Curhat dan jurnal hanya bisa dibaca dari akunmu sendiri." },
  { i: "trash", t: "Kamu yang pegang kendali", d: "Hapus sesi, jurnal, atau seluruh akun kapan saja." },
];


/** One of Rangkul's 3D objects with its own clips: the intro plays when it scrolls into view, a tap plays one more,
 *  and it leans toward your pointer as if it noticed you. */
function Thing({ o, className }: { o: Obj; className: string }) {
  return (
    <div className={className}>
      <ModelView turn src={o.src} label="" loop={o.loop} intro={o.intro} tap={o.tap} every={o.every} tilt={o.tilt ?? 0.2} zoom={o.zoom ?? 1.1} fallback={null} />
    </div>
  );
}
const arrow = <Icon name="arrow" size={16} className="transition-transform duration-150 group-hover/button:translate-x-0.5" />;

/** A chapter heading: numeral and label, then a headline whose first letter is a serif swash. */
function Head({ id, title, lead }: { id: string; title: string; lead: string }) {
  return (
    <>
      <p className="flex items-baseline gap-2 text-sm font-medium text-pen"><span className="font-serif text-base">{no(id)}</span> {CHAPTERS.find((c) => c.id === id)!.label}</p>
      <h2 id={`${id}-h`} className="mt-3 text-[2.3rem] leading-[1.02] sm:text-5xl">
        <em className="font-serif text-[1.3em] font-normal leading-none">{title[0]}</em>{title.slice(1)}
      </h2>
      <p className="mt-5 max-w-lg font-serif text-[1.45rem] leading-snug text-ink">{lead}</p>
    </>
  );
}

/** The chapter's painted tile (public/landing/chapters) as a frame round the app's own screen. */
function Tile({ name, children }: { name: string; children: React.ReactNode }) {
  // A real <img> so the art loads only as its chapter nears (a CSS background downloads with the page).
  return (
    <div className="relative isolate overflow-hidden rounded-3xl p-4 sm:p-7">
      {/* eslint-disable-next-line @next/next/no-img-element -- static painted tile, already webp */}
      <img src={`/landing/chapters/tile-${name}.webp`} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 size-full object-cover" />
      {children}
    </div>
  );
}

/** The chapter's numeral, set huge and faint behind its words: the page reads like a notebook's chapters. */
function Numeral({ id, right }: { id: string; right?: boolean }) {
  return <span aria-hidden="true" className={`pointer-events-none absolute -top-6 -z-10 select-none font-serif text-[11rem] leading-none text-ink/[0.06] lg:text-[17rem] ${right ? "right-0" : "left-0"}`}>{no(id)}</span>;
}

/** A chapter, asymmetric: the words and the app's screen swap sides from one chapter to the next; the screen is
 *  pinned at a slight tilt and drifts against the words as you scroll. The 3D object stays with the words. */
function ObjectChapter({ id, title, lead, href, obj, flip, children }: { id: string; title: string; lead: string; href: string; obj: Obj; flip?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-h`} className="offscreen-skip wrap grid scroll-mt-24 items-center gap-12 overflow-x-clip py-20 outline-none lg:grid-cols-12 lg:py-32">
      <div className={`relative isolate lg:row-start-1 lg:col-span-5 ${flip ? "lg:col-start-8 lg:mt-24" : "lg:-mt-16"}`}>
        <Numeral id={id} right={flip} />
        <div className="relative">
          <Thing o={obj} className={`-ml-3 mb-1 size-36 sm:size-40 ${flip ? "lg:ml-auto lg:-mr-3" : ""}`} />
          <Head id={id} title={title} lead={lead} />
          <Link href={href} className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-6`}>Buka {CHAPTERS.find((c) => c.id === id)!.label.toLowerCase()} {arrow}</Link>
        </div>
      </div>
      <Drift by={flip ? 50 : -40} className={`relative lg:row-start-1 ${flip ? "lg:col-span-6 lg:col-start-1" : "lg:col-span-6 lg:col-start-7"}`}>
        <Reveal>
          <div className={`transition-transform duration-500 hover:rotate-0 ${flip ? "lg:rotate-[1.4deg]" : "lg:-rotate-[1.2deg]"}`}><Tile name={id}>{children}</Tile></div>
        </Reveal>
      </Drift>
    </section>
  );
}

/** Each fact on its own taped note, at its own angle and height. */
const NOTE = ["bg-stabilo-wash -rotate-2 lg:translate-y-4", "bg-mint rotate-[1.5deg] lg:-translate-y-3", "bg-pen-wash -rotate-1 lg:translate-y-7", "bg-redink-wash rotate-2 lg:-translate-y-1"];

export default function Landing() {
  return (
    <>
      <ScrollProgress />
      <SmoothScroll />
      <header className="site-head fixed inset-x-0 top-3 z-40">
        <div className="wrap">
          <div className="neu-raised -mx-2 flex items-center justify-between gap-3 rounded-2xl px-2 py-1.5">
            <Logo />
            <nav aria-label="Halaman" className="hidden items-center gap-1 text-sm font-medium text-ink-soft lg:flex">
              {[["#curhat", "Curhat"], ["#tugas", "Fitur"], ["#cara-kerja", "Cara kerja"], ["#keamanan", "Keamanan"]].map(([h, l]) => (
                <a key={h} href={h} className="rounded-lg px-3 py-1.5 transition-shadow hover:neu-raised-sm hover:text-ink">{l}</a>
              ))}
              <Link href="/bantuan" className="rounded-lg px-3 py-1.5 text-redink transition-shadow hover:neu-raised-sm">Bantuan darurat</Link>
            </nav>
            <div className="flex shrink-0 gap-2">
              <Link href="/masuk" className={`${buttonVariants({ variant: "ghost", size: "sm" })} max-sm:hidden`}>Masuk</Link>
              <Link href="/daftar" className={buttonVariants({ size: "sm" })}>Daftar gratis</Link>
            </div>
          </div>
        </div>
      </header>

      <main id="isi">
        <OpeningScene chapters={CHAPTERS} />
        <ChapterRail chapters={CHAPTERS} />

        <div id="isi-bab" className="paper lg:pl-52">
          <section aria-label="Rangkul dalam angka" className="offscreen-skip wrap pb-10 pt-6">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-6 pt-4 lg:grid-cols-4 lg:gap-x-8">
              {FACTS.map((f, i) => (
                <div key={f.k} className={`relative rounded-[3px] px-5 pb-5 pt-6 shadow-[2px_8px_18px_rgb(110_95_75/0.22)] transition-transform duration-300 hover:rotate-0 ${NOTE[i]}`}>
                  <span aria-hidden="true" className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 bg-white/55 shadow-sm" />
                  <dt className="font-serif text-[2.2rem] leading-none text-ink">{f.k}</dt>
                  <dd className="mt-2 text-sm leading-snug text-ink/75">{f.d}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* I. The slime reads a feeling as it is typed: the same reading the curhat page uses */}
          <section id="curhat" tabIndex={-1} aria-labelledby="curhat-h" className="offscreen-skip wrap grid scroll-mt-24 items-center gap-12 py-20 outline-none lg:grid-cols-12 lg:py-28">
            <div className="relative isolate lg:col-span-5">
              <Numeral id="curhat" />
              <Thing o={{ src: M("heart"), loop: ["Float", "Breathe_4_4"], tap: "Love_Burst", tilt: 0.1 }} className="-ml-3 mb-1 size-36 sm:size-40" />
              <Head id="curhat" title="Teman curhat yang ikut merasakan" lead="Rangkul membaca perasaan dari kata-katamu dan menjawab dengan wajahnya: ikut bernapas saat kamu cemas, menemani saat sedih, merayakan kabar baikmu." />
              <p className="mt-4 max-w-lg text-sm text-ink-soft">Asisten AI, bukan psikolog. Pesan berisiko selalu dijawab hotline terverifikasi.</p>
            </div>
            <Drift by={-40} className="lg:col-span-6 lg:col-start-7"><Reveal><SlimeDemo /></Reveal></Drift>
          </section>

          <ObjectChapter flip id="tugas" title="Semua tenggat di satu board" lead="Board dan tabel per mata kuliah. Tempel pengumuman dosen, Rangkul mengubahnya jadi tugas." href="/daftar" obj={{ src: M("sticky-notes"), intro: "Add_Note", loop: ["Idle"], tap: "Shuffle" }}>
            <div className="neu-raised rounded-2xl p-4">
              <div className="flex items-center justify-between"><p className="font-medium">To do</p><span className="neu-inset-sm rounded-full px-2.5 py-0.5 text-xs">3</span></div>
              <ul className="mt-3 space-y-2.5">
                {[["Normalisasi tabel 3NF", "Basis Data", C.basdat, "lewat 1 hari"], ["Laporan praktikum uji-t", "Statistika", C.stat, "2 hari lagi"], ["Landing page responsif", "Pemrograman Web", C.web, "2 hari lagi"]].map(([t, c, col, due]) => (
                  <li key={t} className="neu-raised-sm flex items-center gap-3 rounded-xl px-3.5 py-3">
                    <span className="h-9 w-1 rounded-full" style={{ background: col }} />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{t}</p><p className="text-xs text-ink-soft">{c}</p></div>
                    <span className={`text-xs font-medium ${due.startsWith("lewat") ? "text-redink" : "text-ink-soft"}`}>{due}</span>
                  </li>
                ))}
              </ul>
            </div>
          </ObjectChapter>

          <ObjectChapter id="kalender" title="Hari yang padat terlihat duluan" lead="Tenggat, blok belajar yang bisa dijadwalkan otomatis, dan sesi konsultasi. Kamis yang menumpuk langsung kelihatan." href="/daftar" obj={{ src: M("desk-calendar"), loop: ["Idle"], every: ["Flip", 4], tap: "Highlight", tilt: 0.3 }}>
            <div className="neu-raised rounded-2xl p-4">
              <div className="flex items-center justify-between"><p className="font-medium">Beban 7 hari ke depan</p><span className="rounded-md bg-redink-wash px-2 py-0.5 text-xs font-medium text-redink">Berat</span></div>
              <div className="mt-3"><WeekChart days={WEEK} compact /></div>
            </div>
          </ObjectChapter>

          <ObjectChapter flip id="jurnal" title="Jurnal yang hanya kamu baca" lead="Pilih mood, tulis sebanyak atau sesedikit yang kamu mau, lalu lihat grafik tujuh hari terakhirmu." href="/daftar" obj={{ src: M("book"), intro: "Open", loop: ["Flip"], tilt: 0.45 }}>
            <div className="neu-raised rounded-2xl p-4">
              <p className="font-medium">Mood 7 hari terakhir</p>
              <svg viewBox="0 0 300 90" className="mt-3 w-full" role="img" aria-label="Grafik mood: naik turun, terendah hari Kamis">
                {[15, 35, 55, 75].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="var(--color-line)" />)}
                <polyline fill="none" stroke="var(--pen)" strokeWidth="2.5" strokeLinejoin="round" points="10,35 58,30 106,55 154,45 202,78 250,50 290,32" />
                {[[10, 35], [58, 30], [106, 55], [154, 45], [202, 78], [250, 50], [290, 32]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" fill="var(--neu-bg)" stroke="var(--pen)" strokeWidth="2" />)}
              </svg>
              <div className="mt-3 flex flex-wrap gap-2">
                {[["Cerah", "#f5e663"], ["Tenang", "#bfe6d3"], ["Biasa saja", "#d6dcee"], ["Lelah", "#c9cff0"], ["Berat", "#efb8a8"]].map(([m, c], i) => (
                  <span key={m} className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${i === 1 ? "neu-inset-sm text-pen" : "neu-raised-sm"}`}><span className="size-2 rounded-full" style={{ background: c }} />{m}</span>
                ))}
              </div>
            </div>
          </ObjectChapter>

          <ObjectChapter id="ringkasan" title="Minggumu dalam satu halaman" lead="Tugas selesai, jam belajar, dan mood rata-rata. Kecil, tapi bukti kamu tetap bergerak." href="/daftar" obj={{ src: M("plant-growth"), intro: "Grow_Pop", loop: ["Sway"], every: ["Butterfly_Visit", 9], tap: "Bloom" }}>
            <div className="neu-raised rounded-2xl p-4">
              <p className="font-medium">Ringkasan minggu ini</p>
              <dl className="mt-3 grid grid-cols-3 gap-2.5">
                {[["Tugas selesai", "5", "dari 7"], ["Jam belajar", "9,5", "jam"], ["Mood", "Tenang", "rata-rata"]].map(([l, v, u]) => (
                  <div key={l} className="neu-inset-sm rounded-xl px-3 py-2.5"><dt className="text-xs text-ink-soft">{l}</dt><dd className="mt-0.5 text-xl font-medium tabular-nums">{v}</dd><dd className="text-xs text-ink-soft">{u}</dd></div>
                ))}
              </dl>
              <div className="neu-inset-sm mt-3 h-3 overflow-hidden rounded-full p-0.5"><div className="h-full w-[71%] rounded-full bg-mint-deep" /></div>
            </div>
          </ObjectChapter>

          {/* VI. How it works: three steps beside the Remotion demo */}
          <section id="cara-kerja" tabIndex={-1} aria-labelledby="cara-kerja-h" className="offscreen-skip wrap grid scroll-mt-24 items-center gap-12 overflow-x-clip py-20 outline-none lg:grid-cols-12 lg:py-28">
            <div className="relative isolate min-w-0 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mt-20">
              <Numeral id="cara-kerja" right />
              <Thing o={{ src: M("laptop"), intro: "Open", loop: ["Typing"], tilt: 0.35 }} className="-ml-3 mb-1 size-36 sm:size-40 lg:ml-auto lg:-mr-3" />
              <Head id="cara-kerja" title="Dari pengumuman ke jadwal belajar" lead="Tempel, lihat, terima. Tiga langkah, dan minggu yang padat jadi punya rencana." />
              <ol className="mt-6 space-y-3">
                {["Tempel pengumuman dosen, periksa tugasnya", "Lihat hari yang menumpuk di board dan kalender", "Terima blok belajar 90 menit dari Rangkul"].map((s, i) => (
                  <li key={s} className="flex items-baseline gap-3 text-[0.95rem]"><span className="font-serif text-lg text-pen">{ROMAN[i]}.</span>{s}</li>
                ))}
              </ol>
            </div>
            <Drift by={45} className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-1">
              <Reveal>
                <div className="neu-raised overflow-hidden rounded-2xl p-2.5 lg:rotate-[1deg]"><div className="overflow-hidden rounded-xl"><FlowVideo /></div></div>
              </Reveal>
            </Drift>
          </section>

          {/* VII. Safety: the real crisis card beside three promises */}
          <section id="keamanan" tabIndex={-1} aria-labelledby="keamanan-h" className="offscreen-skip wrap grid scroll-mt-24 items-center gap-12 py-20 outline-none lg:grid-cols-12 lg:py-28">
            <div className="relative isolate min-w-0 lg:col-span-6">
              <Numeral id="keamanan" />
              <Thing o={{ src: M("shield"), loop: ["Idle"], every: ["Shine", 6], tap: "Protect" }} className="-ml-3 mb-1 size-36 sm:size-40" />
              <Head id="keamanan" title="Curhat dan jurnalmu tetap milikmu" lead="Isi curhat dan jurnal adalah data sensitif. Rangkul memperlakukannya seperti itu sejak awal." />
              <ul className="mt-6 grid gap-3">
                {SAFETY.map((x) => (
                  <li key={x.t} className="flex items-start gap-3">
                    <span className="neu-raised-sm grid size-9 shrink-0 place-items-center rounded-xl text-pen"><Icon name={x.i} size={17} /></span>
                    <div><h3 className="text-[0.95rem] font-medium">{x.t}</h3><p className="text-sm text-ink-soft">{x.d}</p></div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative min-w-0 lg:col-span-5 lg:col-start-8">
              <Drift by={-45}><Reveal><div className="lg:rotate-[1.3deg]"><Tile name="keamanan"><CrisisCard /></Tile></div></Reveal></Drift>
            </div>
          </section>

          {/* the close: the opener's landscape again, at dawn */}
          <section className="offscreen-skip wrap py-16" aria-labelledby="tutup-h">
            <div className="relative flex min-h-[26rem] flex-col items-start justify-end gap-5 overflow-hidden rounded-3xl p-6 sm:min-h-[24rem] sm:flex-row sm:items-end sm:justify-between sm:p-10">
              <picture>
                <source media="(max-width: 767px)" srcSet="/landing/closing/dawn-mobile.webp" />
                <img src="/landing/closing/dawn.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
              </picture>
              <Thing o={{ src: M("campus-bench"), loop: ["Breeze"], every: ["Bird_Visit", 8], tilt: 0.25 }} className="absolute right-[8%] top-[6%] size-56 max-md:hidden" />
              <Thing o={{ src: M("paper-plane"), intro: "Fold", loop: ["Fly"], tap: "Loop" }} className="absolute left-[5%] top-[6%] size-28 max-sm:right-4 max-sm:left-auto" />
              <div className="relative max-w-md rounded-2xl bg-background/70 p-5 backdrop-blur-sm">
                <h2 id="tutup-h" className="text-3xl leading-tight sm:text-[2.4rem]">Minggu depan tidak harus <em className="font-serif font-normal">seberat ini</em></h2>
                <p className="mt-2 text-ink-soft">Buat akun dalam satu menit, lalu tempel pengumuman pertamamu.</p>
              </div>
              <Link href="/daftar" className={`${buttonVariants({ size: "lg" })} relative shrink-0`}>Buat akun gratis {arrow}</Link>
            </div>
          </section>

          <footer className="wrap pb-8 pt-6">
            <div className="grid gap-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <Logo />
                <p className="mt-3 max-w-sm text-sm text-ink-soft">Tugas tertata, hati lega. Rangkul bukan pengganti psikolog atau layanan darurat.</p>
              </div>
              <nav aria-label="Produk" className="grid content-start gap-2 text-sm">
                <p className="font-medium">Produk</p>
                <a href="#tugas" className="text-ink-soft hover:text-ink">Fitur</a>
                <a href="#cara-kerja" className="text-ink-soft hover:text-ink">Cara kerja</a>
                <Link href="/masuk" className="text-ink-soft hover:text-ink">Masuk</Link>
              </nav>
              <nav aria-label="Bantuan" className="grid content-start gap-2 text-sm">
                <p className="font-medium">Bantuan</p>
                <Link href="/bantuan" className="text-redink hover:underline">Layanan darurat</Link>
                <a href="tel:112" className="text-ink-soft hover:text-ink">Darurat nasional 112</a>
                <a href="#keamanan" className="text-ink-soft hover:text-ink">Keamanan data</a>
              </nav>
            </div>
            <p className="mt-8 text-xs text-ink-soft">Mendukung SDG 3: kehidupan sehat dan sejahtera. Dibuat untuk Techcomfest 2027. Ilustrasi dan model 3D dibuat khusus untuk Rangkul.</p>
            <p className="mt-2 text-xs font-medium text-ink">{DISCLAIMER}</p>
          </footer>
        </div>
      </main>
    </>
  );
}
