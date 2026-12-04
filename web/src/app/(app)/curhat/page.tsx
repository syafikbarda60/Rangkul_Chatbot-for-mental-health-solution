"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CrisisCard } from "@/components/CrisisCard";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { btn, panel } from "@/components/ui";
import { fmtDate, fmtDayShort, fmtTime } from "@/lib/format";
import { greetingFor, QUICK_REPLIES, respond, stressLevel, summarize } from "@/lib/mock-ai";
import { act, uid, useRangkul } from "@/lib/store";
import type { ChatMessage, ChatSession } from "@/lib/types";
import { weekLoad } from "@/lib/workload";

const RESUME_MS = 2 * 36e5; // PRD 5.3: continue a session if its last message is under 2 hours old
const MAX_LEN = 1000;

export default function Curhat() {
  const { sessions, tasks, blocks, courses, ready } = useRangkul();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const booted = useRef(false);

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const ordered = useMemo(() => [...sessions].sort((a, b) => +new Date(b.lastMessageAt) - +new Date(a.lastMessageAt)), [sessions]);
  const level = active ? stressLevel(active.messages) : 0;

  function newSession(): string {
    const id = uid();
    const now = new Date().toISOString();
    const hello: ChatMessage = { id: uid(), role: "assistant", text: greetingFor(weekLoad(tasks), courses), category: "sapaan", createdAt: now };
    act((s) => { s.sessions.push({ id, title: "Percakapan baru", status: "open", startedAt: now, lastMessageAt: now, messages: [hello] }); });
    setActiveId(id);
    return id;
  }

  function closeIdle() {
    act((s) => s.sessions.forEach((x) => {
      if (x.status === "open" && Date.now() - +new Date(x.lastMessageAt) > RESUME_MS) Object.assign(x, { status: "closed" }, summarize(x.messages));
    }));
  }

  // Open: close idle sessions, resume a fresh one or start new; ?mulai=atur asks for a schedule right away.
  useEffect(() => {
    if (!ready || booted.current) return; // wait for the persisted store, not the empty server snapshot
    booted.current = true;
    closeIdle();
    const recent = ordered.find((s) => s.status === "open" && Date.now() - +new Date(s.lastMessageAt) < RESUME_MS);
    // One-time boot from the persisted store (an external system), so setState here is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    const id = recent?.id ?? newSession();
    setActiveId(id);
    if (new URLSearchParams(window.location.search).get("mulai") === "atur") {
      window.history.replaceState(null, "", "/curhat");
      send("Tolong bantu bagi waktu tugasku minggu ini.", id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [active?.messages.length, typing]);

  function send(raw: string, sessionId = activeId) {
    const msg = raw.trim().slice(0, MAX_LEN);
    if (!msg || !sessionId || typing) return;
    const now = new Date().toISOString();
    const reply = respond(msg, { tasks, blocks, courses });
    act((s) => {
      const ses = s.sessions.find((x) => x.id === sessionId)!;
      ses.messages.push({ id: uid(), role: "user", text: msg, category: reply.category, createdAt: now });
      ses.lastMessageAt = now;
      if (ses.title === "Percakapan baru") ses.title = summarize(ses.messages).title;
    });
    setText("");
    const post = () => act((s) => {
      const ses = s.sessions.find((x) => x.id === sessionId);
      if (!ses) return;
      const at = new Date().toISOString();
      ses.messages.push({ id: uid(), role: "assistant", text: reply.text, category: reply.category, card: reply.card, createdAt: at });
      ses.lastMessageAt = at;
    });
    // Crisis replies are deterministic and immediate (no model call); others simulate model latency.
    if (reply.category === "krisis") return post();
    setTyping(true);
    setTimeout(() => { post(); setTyping(false); }, 900 + Math.min(1600, reply.text.length * 6));
  }

  function acceptSchedule(messageId: string) {
    act((s) => {
      const m = s.sessions.find((x) => x.id === activeId)?.messages.find((x) => x.id === messageId);
      if (m?.card?.type !== "schedule" || m.card.accepted) return;
      m.card.accepted = true;
      m.card.blocks.forEach((b) => s.blocks.push({ ...b, id: uid() }));
    });
  }

  function finish() {
    if (!active) return;
    const untouched = !active.messages.some((m) => m.role === "user");
    if (untouched && active.status === "open") return; // already a fresh conversation
    act((s) => { const x = s.sessions.find((y) => y.id === active.id); if (x && x.status === "open") Object.assign(x, { status: "closed" }, summarize(x.messages)); });
    newSession();
  }
  function remove(ses: ChatSession) {
    if (!confirm(`Hapus percakapan "${ses.title}"? Isinya tidak bisa dikembalikan.`)) return;
    act((s) => { s.sessions = s.sessions.filter((x) => x.id !== ses.id); });
    if (ses.id === activeId) newSession();
  }
  function report() {
    if (!active) return;
    act((s) => { const x = s.sessions.find((y) => y.id === active.id); if (x) x.reportedAt = new Date().toISOString(); });
  }

  const lastUserCount = active?.messages.filter((m) => m.role === "user").length ?? 0;
  const replies = lastUserCount >= 2 ? QUICK_REPLIES.lanjut : QUICK_REPLIES.awal;

  const sessionList = (
    <div className="flex h-full flex-col">
      <button onClick={() => { finish(); setListOpen(false); }} className={`${btn.primary} w-full`}><Icon name="plus" size={18} /> Percakapan baru</button>
      <p className="mb-2 mt-5 px-1 text-sm font-semibold text-ink-soft">Riwayat</p>
      <ul className="-mx-1 flex-1 space-y-1 overflow-y-auto">
        {ordered.map((s) => (
          <li key={s.id} className="group flex items-center">
            <button
              onClick={() => { setActiveId(s.id); setListOpen(false); }}
              aria-current={s.id === activeId ? "true" : undefined}
              className={`min-w-0 flex-1 rounded-xl px-3 py-2 text-left ${s.id === activeId ? "bg-pen-wash" : "hover:bg-paper"}`}
            >
              <span className="block truncate text-sm font-semibold">{s.title}</span>
              <span className="text-xs text-ink-soft">{s.status === "open" ? "Berlangsung" : `${fmtDayShort(s.lastMessageAt)}, ${fmtDate(s.lastMessageAt)}`}</span>
            </button>
            <button onClick={() => remove(s)} className="rounded-lg p-1.5 text-ink-soft opacity-0 hover:text-redink focus:opacity-100 group-hover:opacity-100" aria-label={`Hapus ${s.title}`}>
              <Icon name="trash" size={16} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="-mb-20 grid h-[calc(100dvh-8.5rem)] gap-5 lg:-mb-6 lg:h-[calc(100dvh-5rem)] lg:grid-cols-[250px_1fr] xl:grid-cols-[250px_1fr_260px]">
      <aside className="hidden lg:block">{sessionList}</aside>

      <section className={`${panel} flex min-h-0 flex-col overflow-hidden`} aria-label="Percakapan">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
          <button onClick={() => setListOpen(true)} className="rounded-lg p-1.5 lg:hidden" aria-label="Riwayat percakapan"><Icon name="menu" /></button>
          <LogoMark size={34} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-base font-bold leading-tight sm:text-lg">{active?.title === "Percakapan baru" || !active ? "Curhat dengan Rangkul" : active.title}</h1>
            <p className="truncate text-xs text-ink-soft">Asisten AI, bukan psikolog.<span className="hidden sm:inline"> Isi percakapan terenkripsi.</span></p>
          </div>
          {active?.status === "open" && <button onClick={finish} className={`${btn.ghost} px-3.5 py-1.5`}>Selesai</button>}
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
          {active?.messages.map((m) => (
            <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex gap-2.5"}>
              {m.role === "assistant" && <span className="mt-1 shrink-0"><LogoMark size={26} /></span>}
              <div className={`max-w-[85%] sm:max-w-[75%] ${m.card ? "w-full" : ""}`}>
                <div className={`whitespace-pre-wrap rounded-3xl px-4 py-2.5 leading-relaxed ${m.role === "user" ? "rounded-br-md bg-pen text-white" : "rounded-tl-md bg-paper"}`}>
                  {m.text}
                </div>
                {m.card?.type === "crisis" && <div className="mt-2"><CrisisCard /></div>}
                {m.card?.type === "schedule" && (
                  <div className="mt-2 rounded-3xl border border-pen/30 bg-pen-wash/50 p-4">
                    <p className="font-display font-bold">Usulan blok belajar</p>
                    <ul className="mt-2 space-y-1.5">
                      {m.card.blocks.map((b, i) => (
                        <li key={i} className="flex items-center gap-3 rounded-2xl bg-sheet px-3 py-2 text-sm">
                          <span className="w-24 shrink-0 font-semibold capitalize">{fmtDayShort(b.start)} {fmtTime(b.start)}</span>
                          <span className="truncate">{b.title}</span>
                        </li>
                      ))}
                    </ul>
                    {m.card.accepted ? (
                      <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-mint-deep"><Icon name="check" size={18} /> Masuk ke kalender. <Link href="/kalender" className="underline">Lihat</Link></p>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button onClick={() => acceptSchedule(m.id)} className={`${btn.primary} py-2`}>Terima jadwal</button>
                        <button onClick={() => send("Jadwalnya kurang cocok, bisa diatur ulang?")} className={`${btn.ghost} py-2`}>Atur ulang</button>
                      </div>
                    )}
                  </div>
                )}
                <p className={`mt-1 px-2 text-[0.7rem] text-ink-soft ${m.role === "user" ? "text-right" : ""}`}>{fmtTime(m.createdAt)}</p>
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex items-center gap-2.5" role="status">
              <LogoMark size={26} />
              <div className="flex gap-1 rounded-3xl rounded-tl-md bg-paper px-4 py-3.5" aria-label="Rangkul sedang mengetik">
                {[0, 1, 2].map((i) => <span key={i} className="typing-dot size-2 rounded-full bg-ink-soft" style={{ animationDelay: `${i * 0.2}s` }} />)}
              </div>
            </div>
          )}
          {level >= 7 && active?.status === "open" && !active.reportedAt && (
            <div className="rounded-3xl bg-redink-wash p-4 xl:hidden">
              <p className="font-semibold text-redink">Kedengarannya sangat berat. Mau konselor menghubungimu?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={report} className={`${btn.danger} py-2`}>Kabari konselor</button>
                <Link href="/bantuan" className={`${btn.ghost} py-2`}>Lihat hotline</Link>
              </div>
            </div>
          )}
          {active?.reportedAt && <p className="rounded-2xl bg-mint/60 px-4 py-2.5 text-center text-sm xl:hidden">Konselor sudah dikabari dan akan meninjau.</p>}
          {active?.status === "closed" && (
            <p className="rounded-2xl bg-paper px-4 py-3 text-center text-sm text-ink-soft">Sesi ini sudah selesai. {active.summary}</p>
          )}
          <div ref={endRef} />
        </div>

        {active?.status === "open" && (
          <div className="border-t border-line px-3 pb-3 pt-2.5 sm:px-5">
            {!typing && (
              <div className="mb-2.5 flex gap-2 overflow-x-auto pb-1">
                {replies.map((r) => (
                  <button key={r} onClick={() => send(r)} className="shrink-0 rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold text-ink-soft hover:border-pen hover:text-pen">{r}</button>
                ))}
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-end gap-2">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
                rows={1}
                maxLength={MAX_LEN}
                placeholder="Tulis apa yang kamu rasakan..."
                aria-label="Pesan"
                className="max-h-36 min-h-12 flex-1 resize-none rounded-3xl border border-line bg-paper px-4 py-3 focus:border-pen focus:outline-none"
              />
              <button disabled={!text.trim() || typing} className="grid size-12 shrink-0 place-items-center rounded-full bg-pen text-white disabled:opacity-40" aria-label="Kirim">
                <Icon name="send" />
              </button>
            </form>
          </div>
        )}
      </section>

      <aside className="hidden space-y-4 overflow-y-auto xl:block">
        <div className={`${panel} p-5`}>
          <p className="font-display font-bold">Suasana percakapan</p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line" role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={level} aria-label="Tingkat beban dari percakapan">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${level * 10}%`, background: level >= 7 ? "var(--color-redink)" : level >= 4 ? "#e0b31c" : "var(--color-mint-deep)" }} />
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {level >= 7 ? "Kedengarannya sangat berat. Pertimbangkan bicara dengan profesional." : level >= 4 ? "Ada beban yang terasa. Pelan-pelan saja." : "Terasa cukup ringan."}
          </p>
          <p className="mt-2 text-xs text-ink-soft">Dibaca dari kata-kata di pesanmu, bukan diagnosis.</p>
        </div>
        <div className={`${panel} p-5`}>
          <p className="font-display font-bold">Coba sebentar</p>
          <ul className="mt-2 space-y-2 text-sm text-ink-soft">
            <li><b className="text-ink">Napas 4-7-8.</b> Tarik 4, tahan 7, buang 8 hitungan.</li>
            <li><b className="text-ink">Grounding 5-4-3-2-1.</b> Sebutkan yang kamu lihat, sentuh, dengar, cium, rasakan.</li>
            <li><b className="text-ink">Pomodoro.</b> 25 menit fokus, 5 menit jeda.</li>
          </ul>
        </div>
        <div className="rounded-3xl bg-redink-wash p-5">
          <p className="font-display font-bold text-redink">Ingin ditindaklanjuti konselor?</p>
          {active?.reportedAt ? (
            <p className="mt-2 text-sm">Permintaanmu sudah diteruskan. Konselor akan meninjau dan menghubungimu. Untuk keadaan darurat, tetap hubungi hotline.</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink/80">Kirim tanda ke tim konselor agar mereka menghubungimu. Isi curhat tidak ikut dibagikan.</p>
              <button onClick={report} className={`${btn.danger} mt-3 w-full py-2`}>Kabari konselor</button>
            </>
          )}
          <Link href="/bantuan" className="mt-3 block text-sm font-semibold text-redink underline">Lihat hotline darurat</Link>
        </div>
      </aside>

      {listOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Riwayat percakapan">
          <button className="absolute inset-0 bg-ink/40" onClick={() => setListOpen(false)} aria-label="Tutup riwayat" />
          <div className="absolute inset-y-0 left-0 w-[82%] max-w-xs bg-sheet p-4">{sessionList}</div>
        </div>
      )}
    </div>
  );
}
