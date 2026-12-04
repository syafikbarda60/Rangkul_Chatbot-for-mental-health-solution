import Link from "next/link";
import { Logo, LogoMark } from "@/components/Logo";
import { Icon } from "@/components/Icon";
import { WeekChart, type ChartDay } from "@/components/WeekChart";
import { btn } from "@/components/styles";

// Static demo week for the hero: Thursday piles up, which is exactly what Rangkul notices.
const C = { basdat: "#3346d3", stat: "#1f6e4c", web: "#b0548a", org: "#c77a12" };
const DEMO: ChartDay[] = [
  { key: "1", label: "Sen", date: "8 Des", today: true, items: [{ title: "Kuis Statistika", color: C.stat }] },
  { key: "2", label: "Sel", date: "9 Des", today: false, items: [] },
  { key: "3", label: "Rab", date: "10 Des", today: false, items: [{ title: "Notulen rapat", color: C.org }] },
  { key: "4", label: "Kam", date: "11 Des", today: false, items: [{ title: "ERD Basis Data", color: C.basdat }, { title: "Laporan uji-t", color: C.stat }, { title: "Landing page", color: C.web }, { title: "Proposal baksos", color: C.org }] },
  { key: "5", label: "Jum", date: "12 Des", today: false, items: [{ title: "Normalisasi 3NF", color: C.basdat }] },
  { key: "6", label: "Sab", date: "13 Des", today: false, items: [] },
  { key: "7", label: "Min", date: "14 Des", today: false, items: [] },
];

const PROBLEMS = [
  { t: "Tugas tersebar", d: "Deadline datang dari grup WhatsApp, LMS, dan pengumuman dosen. Tidak ada satu tampilan yang menunjukkan seberapa berat minggu ini." },
  { t: "Aplikasi produktivitas tidak bertanya kabar", d: "Kalender dan to-do list hanya mencatat. Tidak ada yang bertanya, \"minggu ini terlalu berat, nggak?\"" },
  { t: "Chatbot curhat tidak tahu konteks", d: "Teman curhat AI biasa tidak tahu kamu sedang punya lima deadline, jadi sarannya terasa umum." },
  { t: "Ragu mencari bantuan profesional", d: "Banyak mahasiswa tidak tahu kapan dan bagaimana menghubungi psikolog atau konselor." },
];

const STEPS = [
  { t: "Tempel pengumuman", d: "Salin teks tugas dari dosen atau grup kelas. Rangkul mengubahnya jadi tugas lengkap dengan tenggat, dan kamu memeriksanya dulu." },
  { t: "Lihat bebanmu", d: "Semua tenggat tampil di board dan kalender. Hari yang menumpuk langsung kelihatan." },
  { t: "Rangkul menyapa duluan", d: "Saat minggumu berat, teman curhat AI menanyakan kabar dan menawarkan pembagian waktu." },
  { t: "Terima jadwal, atau cerita dulu", d: "Blok belajar yang kamu setujui masuk ke kalender. Kalau butuh lebih, jadwalkan sesi dengan psikolog." },
];

export default function Landing() {
  return (
    <div className="bg-paper">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav aria-label="Halaman" className="hidden items-center gap-7 text-sm font-semibold text-ink-soft md:flex">
          <a href="#masalah" className="hover:text-ink">Kenapa Rangkul</a>
          <a href="#cara-kerja" className="hover:text-ink">Cara kerja</a>
          <a href="#keamanan" className="hover:text-ink">Keamanan</a>
          <Link href="/bantuan" className="text-redink hover:underline">Bantuan darurat</Link>
        </nav>
        <div className="flex gap-2">
          <Link href="/masuk" className={btn.quiet}>Masuk</Link>
          <Link href="/daftar" className={btn.primary}>Daftar</Link>
        </div>
      </header>

      {/* Hero: the week itself, and Rangkul noticing it */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-14">
        <div>
          <h1 className="text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl lg:text-[4.2rem]">
            Tugas tertata,<br />hati lega.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-soft">
            Rangkul menyatukan tugas, kalender, jurnal, dan teman curhat AI untuk mahasiswa. Rangkul membaca beban mingguanmu,
            lalu menanyakan kabar dan menawarkan pembagian waktu sebelum kamu kewalahan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/daftar" className={`${btn.primary} px-7 py-3 text-base`}>Mulai pakai Rangkul</Link>
            <a href="#cara-kerja" className={`${btn.ghost} px-7 py-3 text-base`}>Lihat cara kerjanya</a>
          </div>
          <p className="mt-5 text-sm text-ink-soft">Gratis untuk mahasiswa. Rangkul bukan pengganti psikolog atau dokter.</p>
        </div>

        <div className="relative">
          <div className="grid-paper rounded-[28px] border border-line bg-sheet p-4 sm:p-6">
            <div className="mb-4 flex items-baseline justify-between">
              <p className="font-display text-lg font-bold">Minggu ini</p>
              <p className="text-sm font-semibold text-redink">7 tugas, 4 di hari Kamis</p>
            </div>
            <WeekChart days={DEMO} />
          </div>
          <div className="relative -mt-6 ml-auto mr-2 max-w-sm rounded-3xl rounded-tr-md border border-line bg-sheet p-4 shadow-[0_18px_40px_-18px_rgb(27_35_51/0.35)] sm:-mr-4">
            <div className="flex items-start gap-3">
              <LogoMark size={30} />
              <div>
                <p className="text-[0.95rem] leading-snug">
                  Hai Dina, Kamis nanti ada empat tenggat sekaligus. Gimana kabarmu? Mau aku bantu cicil mulai malam ini?
                </p>
                <div className="mt-3 flex gap-2">
                  <span className="rounded-full bg-pen px-3 py-1 text-xs font-semibold text-white">Bagi waktunya</span>
                  <span className="rounded-full border border-line px-3 py-1 text-xs font-semibold">Cerita dulu</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem */}
      <section id="masalah" className="border-y border-line bg-sheet">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Kewalahan jarang datang tiba-tiba.</h2>
            <p className="mt-4 max-w-md text-ink-soft">
              Biasanya tandanya sudah ada sejak tugas mulai menumpuk. Masalahnya, tugas, stres, dan kebutuhan bercerita disimpan di tempat yang berbeda-beda.
            </p>
          </div>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {PROBLEMS.map((p) => (
              <div key={p.t} className="border-l-[3px] border-stabilo pl-4">
                <dt className="font-display text-lg font-semibold">{p.t}</dt>
                <dd className="mt-1.5 text-[0.95rem] leading-relaxed text-ink-soft">{p.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* How it works: a real sequence, so numbered */}
      <section id="cara-kerja" className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">Dari pengumuman dosen sampai jadwal yang masuk akal.</h2>
        <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="relative rounded-3xl border border-line bg-sheet p-6">
              <span className="font-display text-5xl font-extrabold text-pen/15">{i + 1}</span>
              <h3 className="mt-2 text-lg font-bold">{s.t}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">{s.d}</p>
            </li>
          ))}
        </ol>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl bg-pen p-7 text-white lg:col-span-2">
            <h3 className="text-2xl font-bold">Teman curhat yang tahu minggumu</h3>
            <p className="mt-3 max-w-xl leading-relaxed text-white/85">
              Rangkul memakai ringkasan bebanmu, jurnal terakhir, dan percakapan sebelumnya sebagai konteks. Rangkul menolak mengerjakan
              tugas atau memberi diagnosis, tapi selalu siap mendengarkan dan membantu mengatur waktu.
            </p>
          </div>
          <div className="rounded-3xl bg-mint p-7">
            <h3 className="text-2xl font-bold">Jurnal dan mood</h3>
            <p className="mt-3 leading-relaxed text-ink/80">Tulis sedikit setiap hari, pilih mood, dan lihat polanya dalam grafik 7 hari.</p>
          </div>
        </div>
      </section>

      {/* Safety */}
      <section id="keamanan" className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Ceritamu milikmu sendiri.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-white/75">
              Isi curhat dan jurnal adalah data sensitif. Rangkul memperlakukannya seperti itu sejak awal.
            </p>
          </div>
          <ul className="space-y-6">
            {[
              { i: "lock" as const, t: "Terenkripsi dan terpisah per akun", d: "Isi pesan, jurnal, dan ringkasan dienkripsi AES-256-GCM. Hanya kamu yang bisa membacanya." },
              { i: "shield" as const, t: "Deteksi krisis tanpa AI", d: "Pesan yang berisiko langsung dijawab dengan kartu hotline terverifikasi dan tombol booking psikolog." },
              { i: "trash" as const, t: "Kamu yang pegang kendali", d: "Hapus sesi curhat, jurnal, atau seluruh akun beserta datanya kapan saja." },
            ].map((x) => (
              <li key={x.t} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-stabilo"><Icon name={x.i} /></span>
                <div>
                  <p className="font-display text-lg font-semibold">{x.t}</p>
                  <p className="mt-1 text-white/70">{x.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 text-center sm:px-8">
        <h2 className="text-3xl font-bold sm:text-5xl">Minggu depan tidak harus seberat ini.</h2>
        <Link href="/daftar" className={`${btn.primary} mt-8 px-8 py-3.5 text-base`}>Buat akun gratis</Link>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Rangkul mendukung SDG 3: kehidupan sehat dan sejahtera. Dibuat untuk Techcomfest 2027.</p>
          <p>
            Dalam keadaan darurat, hubungi <a className="font-semibold text-redink" href="tel:112">112</a> atau{" "}
            <Link className="font-semibold text-redink" href="/bantuan">lihat layanan bantuan</Link>.
          </p>
        </div>
      </footer>
    </div>
  );
}
