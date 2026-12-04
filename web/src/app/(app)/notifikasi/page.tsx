"use client";
import Link from "next/link";
import { btn, Empty, PageHeader } from "@/components/ui";
import { notifications } from "@/lib/notifications";
import { act, useRangkul } from "@/lib/store";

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
        lead="Pengingat tenggat, minggu yang padat, dan sesi konsultasi."
        actions={unread.length > 0 && <button onClick={() => markRead(unread.map((n) => n.id))} className={btn.ghost}>Tandai semua dibaca</button>}
      />
      {list.length === 0 ? (
        <Empty title="Tidak ada pengingat">Semua aman. Pengingat tenggat akan muncul di sini.</Empty>
      ) : (
        <ul className="space-y-2.5">
          {list.map((n) => (
            <li key={n.id}>
              <Link
                href={n.href}
                onClick={() => markRead([n.id])}
                className={`flex items-start gap-3 rounded-3xl border p-4 hover:border-ink/25 ${read.has(n.id) ? "border-line bg-paper" : "border-line bg-sheet"}`}
              >
                <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${read.has(n.id) ? "bg-line" : DOT[n.tone]}`} />
                <span>
                  <span className={`block ${read.has(n.id) ? "font-medium text-ink-soft" : "font-semibold"}`}>{n.title}</span>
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
