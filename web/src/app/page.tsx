import type { Metadata } from "next";
import Link from "next/link";
import { CrisisCard } from "@/components/CrisisCard";
import { Icon, type IconName } from "@/components/Icon";
import { Logo, LogoMark } from "@/components/Logo";
import { FlowVideo, ModelView, Reveal, ScrollProgress, SmoothScroll } from "@/components/landing/Motion";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  other: { "page-type": "software", "site-kind": "software" },
};

const FACTS = [
  { k: "6 fitur", d: "Tugas, kalender, curhat, jurnal, konsultasi, dan ringkasan mingguan" },
  { k: "1 tempel", d: "Pengumuman dosen langsung jadi tugas lengkap dengan tenggat" },
  { k: "119 ext 8", d: "Hotline SEJIWA selalu satu ketuk dari setiap halaman" },
  { k: "Gratis", d: "Untuk semua mahasiswa, tanpa iklan" },
];

// Rangkul's own 3D objects (public/models), one per page of the app they stand for.
const OBJECTS: { src: string; t: string; d: string; icon: IconName; loop?: string[]; intro?: string; tap: string; every?: [string, number]; tilt?: number }[] = [
  { src: "/models/hourglass.glb", t: "Tugas dan tenggat", d: "Board dan tabel untuk semua tenggat, dikelompokkan per mata kuliah.", icon: "tasks", loop: ["Flow"], tap: "Flip", tilt: 0.3 },
  { src: "/models/desk-calendar.glb", t: "Kalender", d: "Tampilan minggu dan bulan untuk tenggat, blok belajar, dan sesi konsultasi.", icon: "calendar", every: ["Flip", 3.2], tap: "Flip", tilt: 0.15 },
  { src: "/models/heart.glb", t: "Jurnal dan mood", d: "Catatan harian dengan pilihan mood dan grafik tujuh hari terakhir.", icon: "heart", loop: ["Float", "Breathe_4_4"], tap: "Beat", tilt: 0.1 },
  { src: "/models/plant-growth.glb", t: "Ringkasan mingguan", d: "Tugas selesai, jam belajar, dan mood minggu ini dalam satu halaman.", icon: "spark", intro: "Grow_Pop", loop: ["Sway"], tap: "Grow_Pop", tilt: 0.3 },
];
const MORE: { i: IconName; t: string; d: string }[] = [
  { i: "paste", t: "Tempel pengumuman", d: "Teks dari dosen atau grup kelas dibaca jadi tugas." },
  { i: "chat", t: "Curhat", d: "Teman curhat AI yang tahu bebanmu minggu ini." },
  { i: "consult", t: "Konsultasi", d: "Pesan sesi daring dengan psikolog atau konselor kampus." },
];

const STEPS = [
  { t: "Tempel pengumuman", d: "Rangkul mengubah teks tugas jadi daftar dengan tenggat. Kamu memeriksa sebelum menyimpan." },
  { t: "Lihat hari yang padat", d: "Tenggat masuk ke board dan kalender. Hari yang menumpuk langsung kelihatan." },
  { t: "Terima jadwal belajar", d: "Rangkul menawarkan blok 90 menit di malam hari sebelum tenggat." },
];

const SAFETY: { i: IconName; t: string; d: string }[] = [
  { i: "shield", t: "Deteksi krisis tanpa AI", d: "Pesan berisiko langsung dijawab kartu hotline terverifikasi." },
  { i: "lock", t: "Data terpisah per akun", d: "Curhat dan jurnal hanya bisa dibaca dari akunmu sendiri." },
  { i: "trash", t: "Kamu yang pegang kendali", d: "Hapus sesi, jurnal, atau seluruh akun kapan saja." },
];

const arrow = <Icon name="arrow" size={16} className="transition-transform duration-150 group-hover/button:translate-x-0.5" />;
const sectionHead = (id: string, label: string, title: string, lead?: string) => (
  <div className="max-w-2xl">
    <p className="text-sm font-medium text-pen">{label}</p>
    <h2 id={id} className="mt-1.5 text-2xl leading-tight sm:text-[2rem]">{title}</h2>
    {lead && <p className="mt-2 text-ink-soft">{lead}</p>}
  </div>
);

/** The hero stage: Rangkul's mascot, the face of the curhat companion, with its first message. */
function MascotStage() {
  return (
    <div className="neu-raised rounded-2xl p-3">
      <div className="neu-inset relative aspect-[4/5] overflow-hidden rounded-xl sm:aspect-[4/3]">
        <ModelView
          src="/models/rangkul-slime.glb"
          label="Rangkul, maskot teman curhat, melambai menyapa"
          intro="Greet"
          loop={["Idle"]}
          tap="Happy"
          tilt={0.12}
          lift={0.22}
          zoom={1.3}
          fallback={<div className="grid size-full place-items-center"><LogoMark size={120} /></div>}
        />
        <p className="neu-raised-sm pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-background px-3 py-1 text-xs font-medium">
          <span className="size-1.5 rounded-full bg-mint-deep" /> Rangkul, teman curhatmu
        </p>
        <div className="neu-raised-sm absolute inset-x-3 bottom-3 rounded-xl rounded-bl-sm bg-background p-3 sm:right-auto sm:max-w-sm">
          <p className="text-sm leading-snug">Hai, Dina. Kamis ada empat tenggat sekaligus. Mau aku bantu cicil mulai malam ini?</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-pen px-3 py-1 text-xs font-medium text-white">Bagi waktunya</span>
            <span className="neu-raised-sm rounded-full px-3 py-1 text-xs font-medium">Cerita dulu</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <>
      <ScrollProgress />
      <SmoothScroll />
      <header className="wrap sticky top-3 z-40 pt-3">
        <div className="neu-raised -mx-2 flex items-center justify-between gap-3 rounded-2xl px-2 py-1.5">
          <Logo />
          <nav aria-label="Halaman" className="hidden items-center gap-1 text-sm font-medium text-ink-soft lg:flex">
            {[["#fitur", "Fitur"], ["#cara-kerja", "Cara kerja"], ["#keamanan", "Keamanan"]].map(([h, l]) => (
              <a key={h} href={h} className="rounded-lg px-3 py-1.5 transition-shadow hover:neu-raised-sm hover:text-ink">{l}</a>
            ))}
            <Link href="/bantuan" className="rounded-lg px-3 py-1.5 text-redink transition-shadow hover:neu-raised-sm">Bantuan darurat</Link>
          </nav>
          <div className="flex shrink-0 gap-2">
            <Link href="/masuk" className={`${buttonVariants({ variant: "ghost", size: "sm" })} max-sm:hidden`}>Masuk</Link>
            <Link href="/daftar" className={buttonVariants({ size: "sm" })}>Daftar gratis</Link>
          </div>
        </div>
      </header>

      <main id="isi">
        {/* Hero: what it is and who it is for on the left, the real dashboard on the right */}
        <section className="hero" data-enter aria-labelledby="hero-h">
          <div className="wrap grid items-center gap-10 py-12 lg:grid-cols-12 lg:py-16">
            <div className="enter lg:col-span-5">
              <p className="neu-inset-sm inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-ink-soft">
                <span className="size-1.5 rounded-full bg-mint-deep" /> Web app untuk mahasiswa
              </p>
              <h1 id="hero-h" className="mt-4 text-[2.25rem] leading-[1.08] sm:text-[2.75rem] lg:text-[3rem]">
                Planner tugas dan teman curhat untuk mahasiswa
              </h1>
              <p className="mt-4 max-w-md leading-relaxed text-ink">
                Rangkul menyatukan tugas, kalender, jurnal, dan teman curhat AI. Saat satu hari mulai menumpuk, Rangkul menyapa duluan dan menawarkan pembagian waktu.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/daftar" className={buttonVariants({ size: "lg" })}>Buat akun gratis {arrow}</Link>
                <a href="#fitur" className={buttonVariants({ variant: "outline", size: "lg" })}>Lihat fitur</a>
              </div>
              <ul className="mt-6 grid gap-2 text-sm text-ink-soft sm:grid-cols-2">
                {["Gratis untuk mahasiswa", "Deteksi krisis tanpa AI", "Data terpisah per akun", "Bisa dipakai di HP"].map((x) => (
                  <li key={x} className="flex items-center gap-2"><Icon name="check" size={16} className="text-mint-deep" /> {x}</li>
                ))}
              </ul>
            </div>
            <div className="enter-media lg:col-span-7">
              <MascotStage />
            </div>
          </div>
        </section>

        {/* Facts at a glance */}
        <section aria-label="Rangkul dalam angka" className="wrap pb-14">
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {FACTS.map((f) => (
              <div key={f.k} className="neu-inset-sm rounded-2xl px-4 py-3.5">
                <dt className="text-xl font-medium text-pen">{f.k}</dt>
                <dd className="mt-1 text-sm leading-snug text-ink-soft">{f.d}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Features: the six destinations of the app, one card each */}
        <section id="fitur" tabIndex={-1} className="wrap py-14 outline-none" aria-labelledby="fitur-h">
          {sectionHead("fitur-h", "Fitur", "Semua yang kamu butuhkan dalam satu minggu kuliah", "Halaman yang saling terhubung: tenggat di Tugas muncul di Kalender, dan teman curhat ikut membacanya. Ketuk objeknya untuk menggerakkan.")}
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OBJECTS.map((o, i) => (
              <li key={o.t}>
                <Reveal delay={i * 0.05} className="neu-raised flex h-full flex-col rounded-2xl p-3">
                  <div className="neu-inset-sm h-44 overflow-hidden rounded-xl">
                    <ModelView
                      src={o.src}
                      label={o.t}
                      loop={o.loop}
                      intro={o.intro}
                      tap={o.tap}
                      every={o.every}
                      tilt={o.tilt}
                      zoom={1.3}
                      fallback={<div className="grid size-full place-items-center text-pen"><Icon name={o.icon} size={40} /></div>}
                    />
                  </div>
                  <div className="px-1.5 pb-1 pt-3">
                    <h3 className="font-medium">{o.t}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{o.d}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {MORE.map((f) => (
              <li key={f.t} className="neu-raised-sm flex items-start gap-3 rounded-2xl p-3.5">
                <span className="neu-inset-sm grid size-9 shrink-0 place-items-center rounded-xl text-pen"><Icon name={f.i} size={17} /></span>
                <div>
                  <h3 className="text-[0.95rem] font-medium">{f.t}</h3>
                  <p className="text-sm text-ink-soft">{f.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works: three steps beside the Remotion demo */}
        <section id="cara-kerja" tabIndex={-1} className="wrap py-14 outline-none" aria-labelledby="cara-h">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              {sectionHead("cara-h", "Cara kerja", "Dari pengumuman dosen ke jadwal belajar")}
              <ol className="mt-6 space-y-3">
                {STEPS.map((s, i) => (
                  <li key={s.t} className="neu-raised-sm flex gap-3 rounded-2xl p-3.5">
                    <span className="neu-inset-sm grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium text-pen">{i + 1}</span>
                    <div>
                      <h3 className="text-[0.95rem] font-medium">{s.t}</h3>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <Reveal className="min-w-0 lg:col-span-7">
              <div className="neu-raised overflow-hidden rounded-2xl p-2.5">
                <div className="overflow-hidden rounded-xl"><FlowVideo /></div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Safety: the real crisis card beside three promises */}
        <section id="keamanan" tabIndex={-1} className="wrap py-14 outline-none" aria-labelledby="aman-h">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              {sectionHead("aman-h", "Keamanan", "Curhat dan jurnalmu tetap milikmu", "Isi curhat dan jurnal adalah data sensitif. Rangkul memperlakukannya seperti itu sejak awal.")}
              <ul className="mt-6 grid gap-3">
                {SAFETY.map((x) => (
                  <li key={x.t} className="flex items-start gap-3">
                    <span className="neu-raised-sm grid size-9 shrink-0 place-items-center rounded-xl text-pen"><Icon name={x.i} size={17} /></span>
                    <div>
                      <h3 className="text-[0.95rem] font-medium">{x.t}</h3>
                      <p className="text-sm text-ink-soft">{x.d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <Reveal className="min-w-0 lg:col-span-5 lg:col-start-8">
              <CrisisCard />
            </Reveal>
          </div>
        </section>

        {/* Close */}
        <section className="wrap py-14" aria-labelledby="tutup-h">
          <div className="neu-raised flex flex-col items-start justify-between gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 id="tutup-h" className="text-2xl leading-tight sm:text-[1.75rem]">Minggu depan tidak harus seberat ini</h2>
              <p className="mt-1.5 text-ink-soft">Buat akun dalam satu menit, lalu tempel pengumuman pertamamu.</p>
            </div>
            <Link href="/daftar" className={`${buttonVariants({ size: "lg" })} shrink-0`}>Buat akun gratis {arrow}</Link>
          </div>
        </section>
      </main>

      <footer className="wrap pb-8 pt-6">
        <div className="grid gap-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-ink-soft">Tugas tertata, hati lega. Rangkul bukan pengganti psikolog atau layanan darurat.</p>
          </div>
          <nav aria-label="Produk" className="grid content-start gap-2 text-sm">
            <p className="font-medium">Produk</p>
            <a href="#fitur" className="text-ink-soft hover:text-ink">Fitur</a>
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
        <p className="mt-8 text-xs text-ink-soft">Mendukung SDG 3: kehidupan sehat dan sejahtera. Dibuat untuk Techcomfest 2027.</p>
      </footer>
    </>
  );
}
