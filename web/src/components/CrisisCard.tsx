import Link from "next/link";
import { HOTLINES } from "@/lib/data";
import { Icon } from "./Icon";

/** Shown instead of an AI reply when a message is flagged (PRD P0: hotline card + booking button). */
export function CrisisCard() {
  return (
    <div className="rounded-3xl border-2 border-redink/40 bg-redink-wash p-5">
      <p className="font-display text-lg font-bold text-redink">Kamu tidak sendirian. Bantuan ada sekarang.</p>
      <ul className="mt-3 space-y-2">
        {HOTLINES.map((h) => (
          <li key={h.phone}>
            <a
              href={`tel:${h.phone.replace(/[^\d+]/g, "")}`}
              className="flex items-center gap-3 rounded-2xl bg-sheet px-4 py-3 hover:ring-2 hover:ring-redink/30"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-redink text-white"><Icon name="phone" size={18} /></span>
              <span className="min-w-0">
                <span className="block font-semibold">{h.name}</span>
                <span className="block text-sm text-ink-soft">{h.phone}. {h.description}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/konsultasi" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          <Icon name="consult" size={16} /> Jadwalkan sesi dengan psikolog
        </Link>
      </div>
      <p className="mt-3 text-xs text-ink-soft">Rangkul bukan layanan darurat. Jika nyawamu dalam bahaya, hubungi 112.</p>
    </div>
  );
}
