// Builds prisma/data/help-services.json from IPK Indonesia's public per-city pages
// (https://data.ipkindonesia.or.id/layanan-psikologi-klinis/): for each city, how many clinical psychologists
// hold an active STR and SIPPK there, and the institutions that offer clinical psychology services.
// Each institution is placed on the map with OpenStreetMap's Nominatim; a city's own position is the fallback.
// Only institutions and counts are kept: no individual psychologist's name.
//
//   node --experimental-strip-types --no-warnings prisma/import-ipk.ts      (about 20 min, polite delays)
//   npx prisma db seed                                                      (loads the JSON into the database)
//
// ponytail: re-run by hand when IPK updates; a cron job if the list must stay fresh on its own.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BASE = "https://data.ipkindonesia.or.id/layanan-psikologi-klinis/";
const OUT = new URL("./data/help-services.json", import.meta.url);
const CACHE = new URL("./data/.geocode-cache.json", import.meta.url);
const UA = "Rangkul/1.0 (student mental-health app; one-off directory import)";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

async function page(url: string) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: { "user-agent": UA } }).catch(() => null);
    if (r?.ok) return r.text();
    await wait(5000);
  }
  throw new Error("cannot read " + url);
}

export function kindOf(name: string) {
  const n = name.toLowerCase();
  if (/\bpuskesmas\b/.test(n)) return "puskesmas";
  if (/\b(rs|rsu|rsud|rsup|rsj|rsjd|rskj|rsia|rumah sakit|hospital)\b/.test(n)) return "rumah_sakit";
  if (/\bklinik\b|\bclinic\b/.test(n)) return "klinik";
  if (/\b(biro|lembaga|praktik|praktek|konsultan|layanan psikologi|psikolog)\b/.test(n)) return "biro";
  return "lainnya";
}

/** One city page: the psychologist count and the institutions (with the page's own maps link, when it has one). */
export function parseCity(html: string) {
  const main = html.slice(html.indexOf('id="sc"'), html.indexOf('id="footer"'));
  const split = main.search(/Daftar Layanan Psikologi Klinis di/i);
  const people = split < 0 ? main : main.slice(0, split);
  const psychologists = (people.match(/\/psikolog-klinis\//g) ?? []).length;
  const services: { name: string; mapsUrl: string | null }[] = [];
  if (split >= 0) {
    const list = main.slice(split).replace(/^[\s\S]*?<\/strong>/, "").split(/<\/div>/i)[0];
    for (const line of list.split(/<br\s*\/?>/i)) {
      const link = line.match(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/i);
      const name = decode((link ? link[2] : line).replace(/<[^>]+>/g, ""));
      if (name.length < 3) continue;
      const href = link?.[1] ?? "";
      services.push({ name, mapsUrl: /google\.[a-z.]+\/maps|goo\.gl\/maps|maps\.app\.goo\.gl|g\.page/.test(href) ? href : null });
    }
  }
  return { psychologists, services };
}

const cache: Record<string, { lat: number; lng: number; address: string; phone: string | null } | null> =
  existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
let lastGeo = 0;
async function geocode(q: string) {
  if (q in cache) return cache[q];
  await wait(Math.max(0, lastGeo + 1100 - Date.now())); // Nominatim's limit: one request a second
  lastGeo = Date.now();
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=id&extratags=1&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "id" } }).catch(() => null);
  const hit = r?.ok ? ((await r.json()) as { lat: string; lon: string; display_name: string; extratags?: Record<string, string> }[])[0] : undefined;
  cache[q] = hit ? {
    lat: +hit.lat, lng: +hit.lon, address: hit.display_name,
    phone: hit.extratags?.phone ?? hit.extratags?.["contact:phone"] ?? null,
  } : null;
  writeFileSync(CACHE, JSON.stringify(cache));
  return cache[q];
}

async function main() {
  mkdirSync(new URL("./data/", import.meta.url), { recursive: true });
  const index = await page(BASE);
  const cities = [...index.matchAll(/<a[^>]*href="https:\/\/data\.ipkindonesia\.or\.id\/layanan-psikologi-klinis\/([a-z0-9-]+)\/"[^>]*>(.*?)<\/a>/gi)]
    .map((m) => ({ slug: m[1], label: decode(m[2].replace(/<[^>]+>/g, "")) }))
    .filter((c, i, all) => all.findIndex((x) => x.slug === c.slug) === i);
  console.log(cities.length, "cities");
  const out = [];
  for (const [i, c] of cities.entries()) {
    await wait(1500);
    const url = BASE + c.slug + "/";
    const { psychologists, services } = parseCity(await page(url));
    const [, name = c.label, province = ""] = c.label.match(/^(.*?)\s*\[(.*)\]$/) ?? [];
    const where = `${name.replace(/\s+/g, " ")}, ${province}, Indonesia`;
    const center = await geocode(where);
    const placed = [];
    for (const s of services) {
      const g = await geocode(`${s.name}, ${name}, Indonesia`);
      placed.push({ name: s.name, kind: kindOf(s.name), mapsUrl: s.mapsUrl, address: g?.address ?? null, phone: g?.phone ?? null,
        lat: g?.lat ?? null, lng: g?.lng ?? null });
    }
    out.push({ slug: c.slug, name, province, psychologists, sourceUrl: url, lat: center?.lat ?? null, lng: center?.lng ?? null, services: placed });
    console.log(`${i + 1}/${cities.length} ${name}: ${psychologists} psikolog, ${placed.length} layanan (${placed.filter((p) => p.lat).length} di peta)`);
    writeFileSync(OUT, JSON.stringify({ source: BASE, checkedAt: new Date().toISOString(), cities: out }, null, 1));
  }
}

if (process.argv[1]?.endsWith("import-ipk.ts")) main().catch((e) => { console.error(e); process.exit(1); });
