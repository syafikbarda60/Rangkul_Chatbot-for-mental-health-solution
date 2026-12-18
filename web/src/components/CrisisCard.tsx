"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Hotline } from "@/lib/types";
import { Icon } from "./Icon";
import { buttonVariants } from "./ui/button";

// The verified numbers live in the database (prisma/seed.ts, GET /api/hotlines). Until they arrive, or if the
// server can't be reached, the national emergency number still shows: a crisis card is never empty.
const EMERGENCY: Hotline = { name: "Panggilan darurat nasional", phone: "112", description: "Untuk keadaan darurat yang mengancam nyawa, 24 jam." };
let cached: Hotline[] | null = null;

export function useHotlines() {
  const [list, setList] = useState<Hotline[]>(cached ?? [EMERGENCY]);
  useEffect(() => {
    if (cached) return;
    api<{ hotlines: Hotline[] }>("/hotlines").then((r) => { if (r.hotlines.length) setList((cached = r.hotlines)); }).catch(() => {});
  }, []);
  return list;
}

/** Shown instead of an AI reply when a message is flagged (PRD P0: hotline card + the way to a psychologist). */
export function CrisisCard() {
  const hotlines = useHotlines();
  return (
    <div className="neu-raised rounded-2xl p-5 ring-2 ring-redink/35">
      <p className="font-display text-lg font-medium text-redink">Kamu tidak sendirian. Bantuan ada sekarang.</p>
      <ul className="mt-4 space-y-3">
        {hotlines.map((h) => (
          <li key={h.phone}>
            <a
              href={`tel:${h.phone.replace(/[^\d+]/g, "")}`}
              className="neu-raised-sm flex items-center gap-3 rounded-2xl px-4 py-3 transition-transform duration-150 hover:-translate-y-px active:neu-pressed"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-redink text-white"><Icon name="phone" size={18} /></span>
              <span className="min-w-0">
                <span className="block font-medium">{h.name}</span>
                <span className="block text-sm text-ink-soft">{h.phone}. {h.description}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/konsultasi" className={buttonVariants({ size: "sm" })}>
          <Icon name="consult" size={16} /> Cari psikolog terdekat
        </Link>
      </div>
      <p className="mt-3 text-xs text-ink-soft">Rangkul bukan layanan darurat. Jika nyawamu dalam bahaya, hubungi 112.</p>
    </div>
  );
}
