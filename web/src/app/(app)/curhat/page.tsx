"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { CrisisCard } from "@/components/CrisisCard";
import { Icon } from "@/components/Icon";
import { NearbyHelp } from "@/components/NearbyHelp";
import { Slime } from "@/components/Slime";
import { feel, NEUTRAL, type SlimeMood } from "@/lib/emotion";
import { panel } from "@/components/kit";
import { fmtDate, fmtDayLong, fmtDayShort, fmtTime, sameDay } from "@/lib/format";
import { DISCLAIMER } from "@/lib/data";
import { greetingFor, QUICK_REPLIES, respond, stressLevel, summarize } from "@/lib/mock-ai";
import { LOCK_MS, lockedUntil } from "@/lib/safety";
import { act, uid, useRangkul } from "@/lib/store";
import type { ChatMessage, ChatSession } from "@/lib/types";
import { weekLoad } from "@/lib/workload";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

const RESUME_MS = 2 * 36e5; // PRD 5.3: continue a session if its last message is under 2 hours old
const MAX_LEN = 1000;
// The plain icon buttons of the chat's top bar, as in a phone's chat app.
const plain = "grid size-10 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-ink/5 active:bg-ink/10";
const dayLabel = (d: string) => sameDay(d, new Date()) ? "Hari ini" : sameDay(d, new Date(Date.now() - 864e5)) ? "Kemarin" : fmtDayLong(d);

export default function Curhat() {
  const { sessions, tasks, blocks, courses, user, chatLockUntil, ready } = useRangkul();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const booted = useRef(false);

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const ordered = useMemo(() => [...sessions].sort((a, b) => +new Date(b.lastMessageAt) - +new Date(a.lastMessageAt)), [sessions]);
  const level = active ? stressLevel(active.messages) : 0;

  // After a self-harm message the chatbot pauses (lib/safety): no AI replies, only people who can help.
  const lock = lockedUntil({ chatLockUntil });
  const [, wake] = useState(0);
  useEffect(() => {
    if (!chatLockUntil) return;
    const ms = +new Date(chatLockUntil) - Date.now();
    if (ms <= 0) return;
    const t = setTimeout(() => wake((x) => x + 1), ms + 500);
    return () => clearTimeout(t);
  }, [chatLockUntil]);

  // The slime reads the draft as it is typed, then holds the feeling of the last message sent.
  const draft = useDeferredValue(text).trim();
  const live = feel(draft);
  const lastUser = active?.messages.findLast((m) => m.role === "user");
  const felt = lastUser ? feel(lastUser.text) : NEUTRAL;
  const neutral = (m: SlimeMood) => m === "Listening" || m === "Idle";
  const mood: SlimeMood = draft
    ? (live.mood === "Listening" ? "Reading" : live.mood)
    : typing ? (neutral(felt.mood) ? "Thinking" : felt.mood)
    : neutral(felt.mood) ? "Idle" : felt.mood;
  const say = draft
    ? (live.heard ? live.line : "Aku dengarkan...")
    : typing ? "Sebentar, aku pikirkan dulu..."
    : lastUser ? felt.line : "Hai, aku Rangkul. Cerita apa saja boleh.";
  const heard = draft ? live.heard : felt.heard;
  // Under the name in the top bar, like a chat app's "online" line.
  const status = lock ? "dijeda demi keamananmu" : typing ? "sedang mengetik..." : draft ? "membaca..." : "mendengarkan";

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
    if (!msg || !sessionId || typing || lockedUntil({ chatLockUntil })) return;
    const now = new Date().toISOString();
    // ponytail: mock replies on the device; the chat API (backend team) replaces `respond` here.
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
      // A self-harm message pauses the chatbot (lib/safety) and points to people who can help.
      if (reply.category === "krisis") { s.chatLockUntil = new Date(Date.now() + LOCK_MS).toISOString(); s.lastCrisisAt = at; }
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
    if (!active || lock) return;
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
      <Button onClick={() => { finish(); setListOpen(false); }} disabled={!!lock} className="w-full"><Icon name="plus" size={18} /> Percakapan baru</Button>
      <p className="mb-2 mt-5 px-1 text-sm font-semibold text-ink-soft">Riwayat</p>
      <ul className="no-scrollbar -mx-1 min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1 py-1">
        {ordered.map((s) => (
          <li key={s.id} className="group flex items-center">
            <button
              onClick={() => { setActiveId(s.id); setListOpen(false); }}
              aria-current={s.id === activeId ? "true" : undefined}
              className={`min-w-0 flex-1 rounded-2xl px-3 py-2 text-left transition-shadow ${s.id === activeId ? "neu-inset-sm" : "hover:neu-raised-sm"}`}
            >
              <span className="block truncate text-sm font-medium">{s.title}</span>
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
    <div className="-mb-8 grid h-[calc(100dvh-10.5rem)] gap-5 lg:-mb-6 lg:h-[calc(100dvh-3.75rem)] xl:grid-cols-[1fr_300px] 2xl:grid-cols-[240px_1fr_300px]">
      <aside className="hidden min-h-0 p-1 2xl:block">{sessionList}</aside>

      {/* A WhatsApp-like room: on a phone it is full screen over the app's bars, like any chat app. */}
      <section className={`${panel} flex min-h-0 flex-col overflow-hidden max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:rounded-none max-lg:shadow-none`} aria-label="Percakapan">
        <header className="z-10 flex items-center gap-1 bg-background px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] shadow-[0_1px_3px_rgb(0_0_0/0.08)] sm:px-3">
          <Link href="/dashboard" className={`${plain} lg:hidden`} aria-label="Kembali ke dashboard"><Icon name="left" size={22} /></Link>
          <button onClick={() => setListOpen(true)} className={`${plain} max-lg:hidden 2xl:hidden`} aria-label="Riwayat percakapan"><Icon name="menu" size={20} /></button>
          {/* the contact photo: Rangkul's face, which changes with how the conversation feels */}
          {/* eslint-disable-next-line @next/next/no-img-element -- a tiny still that swaps with the mood */}
          <span className="size-10 shrink-0 overflow-hidden rounded-full bg-pen-wash"><img src={`/landing/slime/stills/${mood.toLowerCase().replaceAll("_", "-")}.webp`} alt="" className="size-full translate-y-[6%] scale-[1.7] object-cover" /></span>
          <div className="ml-1.5 min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold leading-tight">Rangkul</h1>
            <p className={`truncate text-xs ${lock ? "text-redink" : typing || draft ? "text-pen" : "text-ink-soft"}`} aria-live="polite">{status}</p>
          </div>
          <button onClick={() => setListOpen(true)} className={`${plain} lg:hidden`} aria-label="Riwayat percakapan"><Icon name="clock" size={20} /></button>
          {active?.status === "open" && !lock && <button onClick={finish} className={plain} aria-label="Akhiri sesi, mulai percakapan baru" title="Percakapan baru"><Icon name="edit" size={20} /></button>}
          <Link href="/bantuan" className={`${plain} text-redink`} aria-label="Butuh bantuan sekarang"><Icon name="phone" size={20} /></Link>
        </header>

        <div className="chat-wall flex min-h-0 flex-1 flex-col">
        <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-3 pb-2 pt-3 sm:px-[6%]" aria-live="polite">
          <p className="mx-auto mb-1 w-fit max-w-xs rounded-lg bg-[#fdf3c4] px-3 py-1.5 text-center text-[0.72rem] leading-snug text-ink/75 shadow-sm">
            <Icon name="lock" size={11} className="mr-1 inline -translate-y-px" />Isi percakapan terenkripsi. Rangkul bukan tenaga profesional, tapi jembatan ke bantuan profesional.
          </p>
          {active?.messages.map((m, i) => {
            const prev = active.messages[i - 1];
            const newDay = !prev || !sameDay(m.createdAt, prev.createdAt);
            const first = newDay || prev.role !== m.role; // the first of a run gets the bubble's tail
            const mine = m.role === "user";
            return (
              <div key={m.id} className={first ? "pt-3" : "pt-0.5"}>
                {newDay && <p className="mx-auto mb-3 w-fit rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-ink-soft shadow-sm">{dayLabel(m.createdAt)}</p>}
                <div className={mine ? "flex justify-end" : "flex"}>
                  <div className={`max-w-[85%] sm:max-w-[70%] ${m.card ? "w-full" : ""}`}>
                    <div className={`bubble ${mine ? "bg-[#dde4ff]" : "bg-white"} ${first ? (mine ? "bubble-out rounded-tr-none" : "bubble-in rounded-tl-none") : ""}`}>
                      {m.text}
                      <span className="float-right ml-3 mt-2 flex translate-y-1 items-center gap-0.5 text-[0.68rem] leading-none text-ink-soft">
                        {fmtTime(m.createdAt)}{mine && <Icon name="seen" size={16} className="text-pen" aria-label="Dibaca" />}
                      </span>
                    </div>
                    {m.card?.type === "crisis" && <div className="mt-2 space-y-3"><CrisisCard /><NearbyHelp campus={user?.campus} /></div>}
                    {m.card?.type === "schedule" && (
                      <div className="mt-1 rounded-xl bg-white p-4 shadow-[0_1px_1px_rgb(0_0_0/0.12)]">
                        <p className="font-display font-medium">Usulan blok belajar</p>
                        <ul className="mt-2 space-y-1.5">
                          {m.card.blocks.map((b, i) => (
                            <li key={i} className="flex items-center gap-3 rounded-lg bg-[#f3f0ea] px-3 py-2 text-sm">
                              <span className="w-24 shrink-0 font-medium capitalize tabular-nums">{fmtDayShort(b.start)} {fmtTime(b.start)}</span>
                              <span className="truncate">{b.title}</span>
                            </li>
                          ))}
                        </ul>
                        {m.card.accepted ? (
                          <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-mint-deep"><Icon name="check" size={18} /> Masuk ke kalender. <Link href="/kalender" className="underline">Lihat</Link></p>
                        ) : (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button size="sm" onClick={() => acceptSchedule(m.id)}>Terima jadwal</Button>
                            <Button size="sm" variant="outline" onClick={() => send("Jadwalnya kurang cocok, bisa diatur ulang?")}>Atur ulang jadwal</Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {typing && (
            <div className="flex pt-3" role="status">
              <div className="bubble bubble-in flex gap-1 rounded-tl-none bg-white !py-3.5" aria-label="Rangkul sedang mengetik">
                {[0, 1, 2].map((i) => <span key={i} className="typing-dot size-2 rounded-full bg-ink-soft" style={{ animationDelay: `${i * 0.2}s` }} />)}
              </div>
            </div>
          )}
          {level >= 7 && active?.status === "open" && !active.reportedAt && (
            <div className="mt-3 rounded-xl bg-white p-4 shadow-sm xl:hidden">
              <p className="font-medium text-redink">Kedengarannya sangat berat. Mau konselor menghubungimu?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="destructive" onClick={report}>Kabari konselor</Button>
                <Link href="/bantuan" className={buttonVariants({ variant: "outline", size: "sm" })}>Lihat hotline</Link>
              </div>
            </div>
          )}
          {active?.reportedAt && <p className="mx-auto mt-3 w-fit rounded-lg bg-white/90 px-3 py-1.5 text-center text-xs text-mint-deep shadow-sm xl:hidden">Konselor sudah dikabari dan akan meninjau.</p>}
          {active?.status === "closed" && (
            <p className="mx-auto mt-3 max-w-sm rounded-lg bg-white/90 px-3 py-2 text-center text-xs text-ink-soft shadow-sm">Sesi ini sudah selesai. {active.summary}</p>
          )}
          <div ref={endRef} />
        </div>

        {lock ? (
          <div className="px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_10px_-8px_var(--neu-lo)] sm:px-5" role="status">
            <div className="rounded-2xl bg-redink-wash p-4">
              <p className="flex items-center gap-2 font-medium text-redink"><Icon name="lock" size={18} /> Percakapan dijeda demi keamananmu</p>
              <p className="mt-1 text-sm text-ink/80">
                Yang kamu rasakan sekarang perlu didampingi manusia, bukan AI. Hubungi layanan di atas atau cari bantuan terdekat.
                Rangkul bisa dipakai lagi pukul {fmtTime(lock.toISOString())}.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/bantuan" className={buttonVariants({ variant: "destructive", size: "sm" })}>Bantuan terdekat</Link>
                <Button size="sm" variant="outline" onClick={report} disabled={!!active?.reportedAt}>{active?.reportedAt ? "Konselor sudah dikabari" : "Kabari konselor"}</Button>
              </div>
            </div>
          </div>
        ) : active?.status === "open" && (
          <div className="px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-5">
            {!typing && (
              <div className="no-scrollbar -mx-3 mb-2 flex gap-2 overflow-x-auto px-3 py-1.5 sm:-mx-5 sm:px-5">
                {replies.map((r) => (
                  <button key={r} onClick={() => send(r)} className="shrink-0 rounded-full neu-raised-sm px-3.5 py-1.5 text-sm font-medium text-ink-soft transition-transform hover:-translate-y-px hover:text-pen active:neu-pressed">{r}</button>
                ))}
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-end gap-2">
              {/* Rangkul sits beside what you write and reads it as you type (beside the chat on wide screens). */}
              <span className="-mb-1 size-14 shrink-0 xl:hidden" aria-hidden="true"><Slime mood={mood} greet={false} zoom={1.3} lift={0.06} /></span>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
                rows={1}
                maxLength={MAX_LEN}
                placeholder="Tulis apa yang kamu rasakan..."
                aria-label="Pesan"
                className="field-sizing-content max-h-36 min-h-12 flex-1 resize-none rounded-3xl px-4 py-3"
              />
              <Button size="icon-lg" disabled={!text.trim() || typing} aria-label="Kirim" className="rounded-full">
                <Icon name="up" />
              </Button>
            </form>
          </div>
        )}
        </div>
      </section>

      {/* Rangkul beside the chat, condensed to what fits one screen: its face and the mood, a calming idea, the counselor. */}
      <aside className="hidden min-h-0 flex-col gap-4 p-1 xl:flex">
        <div className={`${panel} p-3`}>
          <div className="neu-inset-sm h-40 overflow-hidden rounded-xl [@media(max-height:760px)]:h-28"><Slime mood={mood} /></div>
          <p className="mt-3 px-1 font-serif text-lg leading-snug" aria-live="polite">{say}</p>
          <p className="mt-1 px-1 text-xs text-ink-soft">{heard ? `Kamu terdengar ${heard}. ` : ""}Dibaca dari kata-katamu, bukan diagnosis.</p>
          <div className="neu-inset-sm mx-1 mt-3 h-2.5 overflow-hidden rounded-full p-0.5" role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={level} aria-label="Tingkat beban dari percakapan">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(level, 0.5) * 10}%`, background: level >= 7 ? "var(--color-redink)" : level >= 4 ? "#e0b31c" : "var(--color-mint-deep)" }} />
          </div>
          <p className="mt-1.5 px-1 text-xs text-ink-soft">
            {level >= 7 ? "Kedengarannya sangat berat. Pertimbangkan bicara dengan profesional." : level >= 4 ? "Ada beban yang terasa. Pelan-pelan saja." : "Suasana percakapan terasa cukup ringan."}
          </p>
        </div>
        <div className={`${panel} p-4 [@media(max-height:820px)]:hidden`}>
          <p className="font-medium">Coba sebentar</p>
          <ul className="mt-1.5 space-y-1 text-[0.8rem] leading-snug text-ink-soft">
            <li><Link href="/napas" className="hover:text-pen"><b className="text-ink">Napas 4-7-8.</b> Tarik 4, tahan 7, buang 8. <span className="font-medium text-pen">Latih bersama Rangkul</span></Link></li>
            <li><b className="text-ink">Grounding 5-4-3-2-1.</b> Lihat, sentuh, dengar, cium, rasakan.</li>
            <li><b className="text-ink">Pomodoro.</b> 25 menit fokus, 5 menit jeda.</li>
          </ul>
        </div>
        <div className={`${panel} mt-auto p-4`}>
          {active?.reportedAt ? (
            <p className="text-sm">Permintaanmu sudah diteruskan ke konselor. Untuk keadaan darurat, tetap hubungi hotline.</p>
          ) : (
            <>
              <p className="text-sm font-medium text-redink">Ingin ditindaklanjuti konselor?</p>
              <p className="mt-1 text-xs text-ink-soft">Isi curhat tidak ikut dibagikan.</p>
              <div className="mt-3 flex items-center gap-3">
                <Button size="sm" variant="destructive" onClick={report}>Kabari konselor</Button>
                <Link href="/bantuan" className="text-sm font-medium text-redink underline">Hotline</Link>
              </div>
            </>
          )}
          <p className="mt-3 border-t border-line pt-2.5 text-[0.7rem] leading-snug text-ink-soft">{DISCLAIMER}</p>
        </div>
      </aside>

      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetContent side="left" className="w-[82%] max-w-xs p-4 pt-14">
          <SheetTitle className="sr-only">Riwayat percakapan</SheetTitle>
          <SheetDescription className="sr-only">Pilih atau mulai percakapan</SheetDescription>
          {sessionList}
        </SheetContent>
      </Sheet>
    </div>
  );
}
