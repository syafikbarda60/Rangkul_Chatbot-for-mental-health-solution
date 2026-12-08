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
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
