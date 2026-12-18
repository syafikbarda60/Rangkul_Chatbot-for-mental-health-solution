import { existsSync, readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

// Verified manually (PRD 5.6). AI may only quote numbers from this list.
const HOTLINES = [
  { name: "Layanan SEJIWA (Kemenkes RI)", phone: "119 ext 8", description: "Konseling kesehatan jiwa gratis dari pemerintah.", isVerified: true },
  { name: "Panggilan darurat nasional", phone: "112", description: "Untuk keadaan darurat yang mengancam nyawa, 24 jam.", isVerified: true },
  { name: "LISA Suicide Prevention Helpline", phone: "+62 811-3855-472", description: "Pendampingan krisis berbahasa Indonesia, 24 jam.", isVerified: true },
];

async function main() {
  for (const h of HOTLINES) {
    // Idempotent: re-run never duplicates, phone is the natural key.
    const existing = await db.hotline.findFirst({ where: { phone: h.phone } });
    if (existing) {
      await db.hotline.update({ where: { id: existing.id }, data: h });
    } else {
      await db.hotline.create({ data: h });
    }
  }
  console.log(`seeded ${HOTLINES.length} hotlines`);
  await seedHelp();
}

type City = { slug: string; name: string; province: string; psychologists: number; sourceUrl: string; lat: number | null; lng: number | null;
  services: { name: string; kind: string; mapsUrl: string | null; address: string | null; phone: string | null; lat: number | null; lng: number | null }[] };

// The help directory from prisma/data/help-services.json (written by prisma/import-ipk.ts). A geocoder match far
// from its own city is a different place with the same name: keep the service, drop the wrong spot.
async function seedHelp() {
  const file = new URL("./data/help-services.json", import.meta.url);
  if (!existsSync(file)) return console.log("no prisma/data/help-services.json yet: run prisma/import-ipk.ts");
  const { cities, checkedAt } = JSON.parse(readFileSync(file, "utf8")) as { cities: City[]; checkedAt: string };
  const far = (a: { lat: number | null; lng: number | null }, b: { lat: number | null; lng: number | null }) =>
    a.lat == null || a.lng == null || b.lat == null || b.lng == null ? false : Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180)) * 111 > 60;
  let services = 0, moved = 0;
  for (const c of cities) {
    const city = { name: c.name, province: c.province, psychologists: c.psychologists, lat: c.lat, lng: c.lng, sourceUrl: c.sourceUrl, checkedAt: new Date(checkedAt) };
    await db.helpCity.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...city }, update: city });
    await db.helpService.deleteMany({ where: { citySlug: c.slug, name: { notIn: c.services.map((s) => s.name.slice(0, 160)) } } });
    for (const s of c.services) {
      const wrong = far(s, c);
      if (wrong) moved++;
      const row = { kind: s.kind, mapsUrl: s.mapsUrl?.slice(0, 300) ?? null, address: wrong ? null : s.address?.slice(0, 400) ?? null,
        phone: wrong ? null : s.phone?.slice(0, 40) ?? null, lat: wrong ? null : s.lat, lng: wrong ? null : s.lng };
      const name = s.name.slice(0, 160);
      await db.helpService.upsert({ where: { citySlug_name: { citySlug: c.slug, name } }, create: { citySlug: c.slug, name, ...row }, update: row });
      services++;
    }
  }
  console.log(`seeded ${cities.length} cities, ${services} help services (${moved} far-off map matches dropped)`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
