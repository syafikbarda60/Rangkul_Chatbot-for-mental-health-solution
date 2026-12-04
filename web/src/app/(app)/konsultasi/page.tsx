"use client";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { btn, Field, input, Modal, PageHeader, panel } from "@/components/ui";
import { COUNSELORS } from "@/lib/data";
import { dayKey, fmtDate, fmtDayLong, fmtDayShort, fmtTime } from "@/lib/format";
import { act, uid, useRangkul } from "@/lib/store";
import type { Slot } from "@/lib/types";

export default function Konsultasi() {
  const { slots, bookings } = useRangkul();
  const [counselorId, setCounselorId] = useState(COUNSELORS[0].id);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [done, setDone] = useState(false);

  const booked = new Set(bookings.map((b) => b.slotId));
  const open = useMemo(
    () => slots.filter((s) => s.counselorId === counselorId && !booked.has(s.id) && new Date(s.start) > new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slots, counselorId, bookings],
  );
  const days = [...new Map(open.map((s) => [dayKey(s.start), s.start])).values()];
  const activeDay = day && days.some((d) => dayKey(d) === day) ? day : days[0] ? dayKey(days[0]) : null;
  const daySlots = open.filter((s) => dayKey(s.start) === activeDay);
  const counselor = (id: string) => COUNSELORS.find((c) => c.id === id)!;
  const mine = [...bookings].sort((a, b) => +new Date(a.start) - +new Date(b.start));

  function confirmBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot) return;
    const note = String(new FormData(e.currentTarget).get("note")).trim();
    act((s) => s.bookings.push({
      id: uid(), slotId: slot.id, counselorId: slot.counselorId, start: slot.start, end: slot.end,
      status: "menunggu", note, createdAt: new Date().toISOString(),
    }));
    setDone(true);
  }
  function cancel(id: string) {
    if (!confirm("Batalkan sesi ini?")) return;
    act((s) => { s.bookings = s.bookings.filter((b) => b.id !== id); });
  }

  return (
    <>
      <PageHeader title="Konsultasi" lead="Jadwalkan sesi dengan psikolog atau konselor. Gratis dan rahasia. Sesi yang kamu pilih ikut tampil di kalender." />

      {mine.length > 0 && (
        <section className="mb-8" aria-label="Sesi kamu">
          <h2 className="mb-3 text-xl font-bold">Sesi kamu</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {mine.map((b) => {
              const c = counselor(b.counselorId);
              const past = new Date(b.end) < new Date();
              return (
                <li key={b.id} className={`${panel} flex items-center gap-4 p-4 ${past ? "opacity-60" : ""}`}>
                  <div className="w-16 shrink-0 rounded-2xl bg-ink py-2 text-center text-white">
                    <p className="text-xs capitalize">{fmtDayShort(b.start)}</p>
                    <p className="font-display text-2xl font-bold leading-none">{new Date(b.start).getDate()}</p>
                    <p className="text-xs">{fmtTime(b.start)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className={`text-sm font-semibold ${b.status === "menunggu" ? "text-[#8a6d00]" : "text-mint-deep"}`}>
                      {past ? "Selesai" : b.status === "menunggu" ? "Menunggu konfirmasi" : "Terkonfirmasi"}
                    </p>
                    {b.note && <p className="truncate text-sm text-ink-soft">{b.note}</p>}
                  </div>
                  {!past && <button onClick={() => cancel(b.id)} className={`${btn.quiet} hover:bg-redink-wash hover:text-redink`}>Batalkan</button>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <section aria-label="Pilih konselor">
          <h2 className="mb-3 text-xl font-bold">Pilih konselor</h2>
          <ul className="space-y-3">
            {COUNSELORS.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => { setCounselorId(c.id); setDay(null); }}
                  aria-pressed={counselorId === c.id}
                  className={`flex w-full gap-4 rounded-3xl border p-4 text-left transition-colors ${counselorId === c.id ? "border-pen bg-pen-wash/60" : "border-line bg-sheet hover:border-ink/25"}`}
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint font-display text-lg font-bold text-mint-deep">
                    {c.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{c.name}</span>
                    <span className="text-sm font-semibold capitalize text-pen">{c.type}</span>
                    <span className="mt-1 block text-sm text-ink-soft">{c.bio}</span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {c.focus.map((f) => <span key={f} className="rounded-md bg-paper px-2 py-0.5 text-xs font-semibold text-ink-soft">{f}</span>)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${panel} h-fit p-5 sm:p-6`} aria-label="Pilih jadwal">
          <h2 className="text-xl font-bold">Pilih waktu</h2>
          {days.length === 0 ? (
            <p className="mt-4 text-ink-soft">Belum ada jadwal terbuka untuk konselor ini. Coba konselor lain, atau hubungi hotline jika mendesak.</p>
          ) : (
            <>
              <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-2">
                {days.map((d) => (
                  <button
                    key={dayKey(d)}
                    onClick={() => setDay(dayKey(d))}
                    aria-pressed={activeDay === dayKey(d)}
                    className={`w-16 shrink-0 rounded-2xl border py-2 text-center ${activeDay === dayKey(d) ? "border-pen bg-pen text-white" : "border-line hover:border-ink/25"}`}
                  >
                    <span className="block text-xs capitalize">{fmtDayShort(d)}</span>
                    <span className="block font-display text-xl font-bold">{new Date(d).getDate()}</span>
                    <span className="block text-[0.68rem]">{fmtDate(d).split(" ")[1]}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {daySlots.map((s) => (
                  <button key={s.id} onClick={() => { setSlot(s); setDone(false); }} className="rounded-2xl border border-line py-3 font-semibold hover:border-pen hover:text-pen">
                    {fmtTime(s.start)} - {fmtTime(s.end)}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-sm text-ink-soft">Sesi berlangsung 60 menit secara daring. Tautan dikirim setelah konselor mengonfirmasi.</p>
            </>
          )}
        </section>
      </div>

      <Modal open={slot !== null} onClose={() => setSlot(null)} title={done ? "Permintaan terkirim" : "Konfirmasi sesi"}>
        {slot && (done ? (
          <div className="space-y-4">
            <p className="flex items-center gap-2 font-semibold text-mint-deep"><Icon name="check" /> Sesi masuk ke kalendermu dengan status menunggu konfirmasi.</p>
            <p className="text-ink-soft">Konselor biasanya mengonfirmasi dalam 1x24 jam. Kalau keadaan mendesak, jangan menunggu: hubungi hotline.</p>
            <button onClick={() => setSlot(null)} className={btn.primary}>Selesai</button>
          </div>
        ) : (
          <form onSubmit={confirmBooking} className="space-y-4">
            <div className="rounded-2xl bg-paper p-4">
              <p className="font-semibold">{counselor(slot.counselorId).name}</p>
              <p className="text-sm capitalize text-ink-soft">{fmtDayLong(slot.start)}, {fmtTime(slot.start)} - {fmtTime(slot.end)}</p>
            </div>
            <Field label="Yang ingin kamu bicarakan" hint="Opsional. Hanya dibaca oleh konselor yang kamu pilih.">
              <textarea name="note" rows={3} maxLength={500} className={input} placeholder="Misalnya: sulit tidur sejak tugas menumpuk" />
            </Field>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSlot(null)} className={btn.ghost}>Batal</button>
              <button className={btn.primary}>Minta sesi</button>
            </div>
          </form>
        ))}
      </Modal>
    </>
  );
}
