"use client";
// Konsultasi: where to find a clinical psychologist nearby, from IPK Indonesia's directory (GET /api/help).
// Rangkul points the way and the student contacts the service directly, so there is no booking to confirm.
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { HelpMap } from "@/components/HelpMap";
import { NearbyHelp } from "@/components/NearbyHelp";
import { useHotlines } from "@/components/CrisisCard";
import { PageHeader, panel } from "@/components/kit";
import { api } from "@/lib/api";
import { directionsUrl, fmtKm, KIND_LABEL, nearest, places, type LatLng } from "@/lib/help";
import { fmtDate } from "@/lib/format";
import { useRangkul } from "@/lib/store";
import type { HelpCity } from "@/lib/types";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";

const IPK_SEARCH = "https://data.ipkindonesia.or.id/cari-psikolog/";
const PAGE_SIZE = 4;

const STEPS = [
  { n: "1", title: "Mulai dari psikolog", text: "Psikolog klinis di rumah sakit, puskesmas, atau biro psikologi. Untuk konsultasi dan terapi." },
  { n: "2", title: "Psikiater bila perlu", text: "Kalau butuh obat atau penanganan medis, psikolog akan merujukmu ke psikiater." },
  { n: "3", title: "Darurat? Jangan menunggu", text: "Ke IGD rumah sakit terdekat atau hubungi nomor di bawah, sekarang juga." },
];

export default function Konsultasi() {
  const { user } = useRangkul();
  const hotlines = useHotlines();
  const [cities, setCities] = useState<HelpCity[] | null>(null);
  const [error, setError] = useState("");
  const [me, setMe] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api<{ cities: HelpCity[] }>("/help")
      .then(({ cities }) => setCities(cities))
      .catch((e) => setError((e as Error).message));
  }, []);

  // Until the student picks, a first guess from the campus or school name ("Universitas Diponegoro Semarang" -> Semarang).
  const campus = user?.campus?.toLowerCase() ?? "";
  const guess = campus ? cities?.find((c) => c.services.length && campus.includes(c.name.toLowerCase()))?.slug : undefined;
  const citySlug = me ? "" : chosen ?? guess ?? "";

  const all = useMemo(() => places(cities ?? []), [cities]);
  const city = cities?.find((c) => c.slug === citySlug) ?? null;
  const origin: LatLng | null = me ?? (city?.lat != null && city.lng != null ? { lat: city.lat, lng: city.lng } : null);
  const list = useMemo(() => (origin ? nearest(all, origin, all.length) : []), [all, origin?.lat, origin?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const visibleList = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const focus = useMemo(() => (origin ? { ...origin, zoom: me ? 12 : 11 } : null), [origin?.lat, origin?.lng, me]); // eslint-disable-line react-hooks/exhaustive-deps
  // The city whose psychologists to count: the chosen one, or the one the nearest place is in.
  const here = city ?? (list[0] ? cities?.find((c) => c.slug === list[0].citySlug) : null) ?? null;

  function locate() {
    if (!navigator.geolocation) return setError("Browser ini tidak bisa membaca lokasi. Pilih kotamu saja.");
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (p) => { setMe({ lat: p.coords.latitude, lng: p.coords.longitude }); setPage(1); setLocating(false); },
      () => { setError("Lokasi tidak diizinkan. Pilih kotamu saja."); setLocating(false); },
      { timeout: 10000, maximumAge: 6e5 },
    );
  }

  const withServices = (cities ?? []).filter((c) => c.services.length);
  const provinces = [...new Set(withServices.map((c) => c.province))];
  const total = all.length;

  return (
    <>
      <PageHeader title="Konsultasi" lead="Temukan psikolog klinis dan layanan psikologi terdekat, lalu hubungi mereka langsung untuk membuat janji." />

      <section aria-label="Alur mencari bantuan" className="mb-6 grid gap-4 md:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className={`${panel} flex gap-4 p-5`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pen font-display text-lg text-white">{s.n}</span>
            <span>
              <span className="block font-medium">{s.title}</span>
              <span className="mt-1 block text-sm text-ink-soft">{s.text}</span>
            </span>
          </div>
        ))}
      </section>

      <section aria-label="Lokasi" className={`${panel} mb-5 flex flex-wrap items-end gap-3 p-4 sm:p-5`}>
        <Button onClick={locate} disabled={locating}><Icon name="pin" size={18} /> {locating ? "Mencari lokasimu..." : me ? "Perbarui lokasiku" : "Pakai lokasiku"}</Button>
        <label className="min-w-56 flex-1 text-sm font-medium">
          <span className="mb-1 block text-ink-soft">atau pilih kota</span>
          <NativeSelect value={citySlug} onChange={(e) => { setChosen(e.target.value); setMe(null); setPicked(null); setPage(1); }} className="w-full" aria-label="Kota">
            <NativeSelectOption value="">{cities ? "Pilih kota..." : "Memuat daftar kota..."}</NativeSelectOption>
            {provinces.map((p) => (
              <optgroup key={p} label={p}>
                {withServices.filter((c) => c.province === p).map((c) => <NativeSelectOption key={c.slug} value={c.slug}>{c.name}</NativeSelectOption>)}
              </optgroup>
            ))}
          </NativeSelect>
        </label>
        <p className="w-full text-xs text-ink-soft">Lokasimu hanya dipakai di perangkat ini untuk mengurutkan jarak, dan tidak dikirim atau disimpan.</p>
        {error && <p role="alert" className="w-full text-sm text-redink">{error}</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className={`${panel} h-fit p-2 lg:sticky lg:top-8`}>
          <HelpMap places={all} focus={focus} me={me} picked={picked} onPick={setPicked} />
        </div>

        <section aria-label="Layanan terdekat" className="min-w-0">
          {!cities && !error && <div className="neu-inset h-64 animate-pulse rounded-2xl" aria-label="Memuat" />}
          {cities && !origin && (
            <div className={`${panel} p-6`}>
              <p className="font-medium">{total} layanan psikologi klinis di {withServices.length} kota</p>
              <p className="mt-2 text-sm text-ink-soft">Pakai lokasimu atau pilih kota untuk melihat yang paling dekat. Ketuk titik di peta untuk melihat namanya.</p>
            </div>
          )}
          {here && (
            <div className="mb-4 rounded-2xl bg-stabilo/40 px-4 py-3 text-sm">
              <b>{here.psychologists} psikolog klinis</b> dengan STR dan SIPPK aktif terdaftar di {here.name}.{" "}
              <a href={IPK_SEARCH} target="_blank" rel="noopener noreferrer" className="font-medium text-pen underline-offset-2 hover:underline">Cari namanya di direktori IPK</a>
            </div>
          )}
          <ul className="space-y-3">
             {visibleList.map((p) => (
              <li key={p.id}>
                <div className={`rounded-2xl p-4 transition-[box-shadow] duration-150 ${picked === p.id ? "neu-inset" : "neu-raised"}`}>
                  <div className="flex items-start gap-3">
                    <button type="button" onClick={() => setPicked(p.id)} className="min-w-0 flex-1 text-left" aria-label={`${p.name}, tunjukkan di peta`}>
                      <span className="block font-medium hover:text-pen">{p.name}</span>
                      <span className="text-sm text-ink-soft">{KIND_LABEL[p.kind]} · {p.city}</span>
                    </button>
                    <span className="shrink-0 text-sm font-medium tabular-nums text-pen">{p.approx ? (me ? `± ${fmtKm(p.km)}` : "") : fmtKm(p.km)}</span>
                  </div>
                  {p.address && <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{p.address}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a href={directionsUrl(p)} target="_blank" rel="noopener noreferrer" className="neu-raised-sm inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium hover:text-pen active:neu-pressed">
                      <Icon name="arrow" size={16} /> Petunjuk arah
                    </a>
                    {p.phone && (
                      <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} className="neu-raised-sm inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium hover:text-pen active:neu-pressed">
                        <Icon name="phone" size={16} /> {p.phone}
                      </a>
                    )}
                  </div>
                  {p.approx && <p className="mt-2 text-xs text-ink-soft">Titik persisnya belum ada di peta; jarak dihitung dari pusat kota.</p>}
                </div>
              </li>
             ))}
           </ul>
           {list.length > PAGE_SIZE && (
             <nav aria-label="Pagination layanan terdekat" className="mt-4 flex items-center justify-between gap-3">
               <Button type="button" variant="outline" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>
                 Sebelumnya
               </Button>
               <span className="text-sm text-ink-soft" aria-live="polite">Halaman {page} dari {pageCount}</span>
               <Button type="button" variant="outline" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount}>
                 Berikutnya
               </Button>
             </nav>
           )}
         </section>
      </div>

      <section aria-label="Bantuan darurat" className={`${panel} mt-6 p-5`}>
        <p className="font-display text-lg font-medium text-redink">Butuh bantuan sekarang?</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {hotlines.map((h) => (
            <li key={h.phone}>
              <a href={`tel:${h.phone.replace(/[^\d+]/g, "")}`} className="neu-raised-sm flex h-full flex-col rounded-xl px-4 py-3 hover:text-redink active:neu-pressed">
                <span className="font-medium">{h.phone}</span>
                <span className="text-sm text-ink-soft">{h.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6" aria-label="Cari di Google Maps"><NearbyHelp campus={user?.campus} /></section>

      {cities?.[0] && (
        <p className="mt-6 text-xs text-ink-soft">
          Sumber: <a href={cities[0].sourceUrl.replace(/[^/]+\/$/, "")} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Direktori Psikologi Klinis IPK Indonesia</a>,
          diperiksa {fmtDate(cities[0].checkedAt)}. Posisi di peta dari OpenStreetMap dan bisa meleset; selalu hubungi layanannya dulu sebelum datang.
        </p>
      )}
    </>
  );
}
