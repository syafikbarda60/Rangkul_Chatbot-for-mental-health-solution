"use client";
import Link from "next/link";
import { Empty, PageHeader } from "@/components/kit";
import { notifications } from "@/lib/notifications";
import { act, useRangkul } from "@/lib/store";
import { Button } from "@/components/ui/button";

const DOT = { info: "bg-pen", warn: "bg-redink", ok: "bg-mint-deep" };

export default function Notifikasi() {
  const state = useRangkul();
  const list = notifications(state);
  const read = new Set(state.readNotifs);
  const unread = list.filter((n) => !read.has(n.id));
  const markRead = (ids: string[]) => act((s) => { s.readNotifs = [...new Set([...s.readNotifs, ...ids])].slice(-300); });

  return (
    <>
      <PageHeader
        title="Notifikasi"
        lead="Check-in kabarmu, pengingat tenggat, jadwal otomatis, dan sesi konsultasi."
        actions={unread.length > 0 && <Button onClick={() => markRead(unread.map((n) => n.id))} variant="outline">Tandai semua dibaca</Button>}
      />
      {list.length === 0 ? (
        <Empty title="Tidak ada pengingat">Semua aman. Pengingat tenggat akan muncul di sini.</Empty>
      ) : (
        <ul className="space-y-4">
          {list.map((n) => (
            <li key={n.id}>
              <Link
                href={n.href}
                onClick={() => markRead([n.id])}
                className={`flex items-start gap-3 rounded-2xl p-4 transition-[box-shadow,transform] duration-150 ${read.has(n.id) ? "neu-inset-sm" : "neu-raised-sm hover:-translate-y-0.5"}`}
              >
                <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${read.has(n.id) ? "bg-ink-soft/30" : DOT[n.tone]}`} />
                <span>
                  <span className={`block ${read.has(n.id) ? "text-ink-soft" : "font-medium"}`}>{n.title}</span>
                  <span className="text-sm text-ink-soft">{n.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
