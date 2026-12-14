"use client";
import { ask } from "@/components/Pop";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { CrisisCard } from "@/components/CrisisCard";
import { Icon } from "@/components/Icon";
import { NativeSelect } from "@/components/ui/native-select";
import { NearbyHelp } from "@/components/NearbyHelp";
import { Slime } from "@/components/Slime";
import { addTaskDraft } from "@/components/TaskForm";
import { feel, NEUTRAL, type SlimeMood } from "@/lib/emotion";
import { panel } from "@/components/kit";
import { fmtDate, fmtDayLong, fmtDayShort, fmtTime, sameDay } from "@/lib/format";
import { DISCLAIMER, moodOf } from "@/lib/data";
import { api, ApiError } from "@/lib/api";
import { greetingFor, QUICK_REPLIES, stressLevel } from "@/lib/mock-ai";
import { lockedUntil } from "@/lib/safety";
import { act, uid, useRangkul } from "@/lib/store";
import { requestedTaskStatus, taskForStatusChange } from "@/lib/task-status";
import type { ChatMessage, ChatSession } from "@/lib/types";
import { weekLoad } from "@/lib/workload";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

const MAX_LEN = 1000;
const RESUME_MS = 2 * 3600e3;
type SessionRow = Omit<ChatSession, "messages">;
type ChatReply = { messages: ChatMessage[]; category: NonNullable<ChatMessage["category"]>; source: "model" | "local"; lockedUntil?: string };
// The plain icon buttons of the chat's top bar, as in a phone's chat app.
const plain = "grid size-10 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-ink/5 active:bg-ink/10";
const still = (m: SlimeMood) => `/landing/slime/stills/${m.toLowerCase().replaceAll("_", "-")}.webp`;
// The time beside each chat in the list, as a chat app writes it.
const listTime = (d: string) => sameDay(d, new Date()) ? fmtTime(d) : sameDay(d, new Date(Date.now() - 864e5)) ? "Kemarin" : Date.now() - +new Date(d) < 6 * 864e5 ? fmtDayShort(d) : fmtDate(d);
// How the slime answers the topic of Rangkul's own reply, for a few seconds after it lands, before it
// settles back into the feeling of what you wrote.
type Topic = NonNullable<ChatMessage["category"]> | "jadwal_diterima";
const REACT: Record<Topic, { mood: SlimeMood; line: string } | null> = {
  krisis: { mood: "Hug", line: "Aku di sini. Kamu tidak sendirian." },
  atur_tugas: { mood: "Nod", line: "Yuk, kita bagi pelan-pelan." },
  tambah_tugas: { mood: "Happy", line: "Siap, kita catat task-nya!" },
  ubah_status_tugas: null,
  di_luar_topik: { mood: "Shy", line: "Hehe, yang itu bukan bagianku." },
  sapaan: { mood: "Greet", line: "Hai! Senang kamu mampir." },
  jadwal_diterima: { mood: "Celebrate", line: "Yay, sudah masuk kalender!" },
  curhat: null, // a heart-to-heart keeps your own feeling (below)
};
const dayLabel = (d: string) => sameDay(d, new Date()) ? "Hari ini" : sameDay(d, new Date(Date.now() - 864e5)) ? "Kemarin" : fmtDayLong(d);

function assistantText(text: string) {
  return text.split(/(\*\*[^*\r\n]+\*\*)/g).map((part, index) =>
    index % 2 ? <strong key={index}>{part.slice(2, -2)}</strong> : part);
}

export default function Curhat() {
  const { sessions, tasks, blocks, bookings, courses, journals, user, chatLockUntil, ready } = useRangkul();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [pendingMessageId, setPendingMessageId] = useState<string | null>(null);
  const typing = pendingMessageId !== null;
  const [notice, setNotice] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(90);
  const [journalId, setJournalId] = useState("");
  const [sendJournalNote, setSendJournalNote] = useState(false);
  const selectedJournal = journals.find((entry) => entry.id === journalId);
  const [listOpen, setListOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<"all" | "open" | "closed">("all");
  const [info, setInfo] = useState(false); // Rangkul's info drawer beside the chat (wide screens)
  const [infoSheet, setInfoSheet] = useState(false); // the same info as a sheet on smaller screens
  const endRef = useRef<HTMLDivElement>(null);
  const booted = useRef<string | null>(null);
  const sending = useRef(false);
  const changing = useRef(false);
  const [react, setReact] = useState<{ mood: SlimeMood; line: string } | null>(null);
  const reactTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function reactTo(topic: Topic) {
    const r = REACT[topic];
    if (!r) return;
    clearTimeout(reactTimer.current);
    setReact(r);
    reactTimer.current = setTimeout(() => setReact(null), 4500);
  }
  useEffect(() => () => clearTimeout(reactTimer.current), []);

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
  // What the slime shows, strongest first: what you are writing now, then thinking while it replies, then its
  // reaction to the topic of its reply, then the feeling of the last thing you sent.
  const mood: SlimeMood = draft
    ? (live.mood === "Listening" ? "Reading" : live.mood)
    : typing ? (neutral(felt.mood) ? "Thinking" : felt.mood)
    : react ? react.mood
    : neutral(felt.mood) ? "Idle" : felt.mood;
  const say = draft
    ? (live.heard ? live.line : "Aku dengarkan...")
    : typing ? "Sebentar, aku pikirkan dulu..."
    : react ? react.line
    : lastUser ? felt.line : "Hai, aku Rangkul. Cerita apa saja boleh.";
  const heard = draft ? live.heard : felt.heard;
  // Under the name in the top bar, like a chat app's "online" line.
  const status = lock ? "dijeda demi keamananmu" : typing ? "sedang mengetik..." : draft ? "membaca..." : "mendengarkan";

  function fail(e: unknown) {
    if (e instanceof ApiError && e.data.lockedUntil) {
      act((s) => { if (s.user?.id === user?.id) s.chatLockUntil = e.data.lockedUntil!; });
    }
    setNotice(e instanceof Error ? e.message : "Layanan Curhat belum bisa dihubungi.");
  }

  async function readSession(id: string) {
    const { messages } = await api<{ messages: ChatMessage[] }>("/chat/sessions/" + id + "/messages");
    act((s) => {
      if (s.user?.id !== user?.id) return;
      const session = s.sessions.find((item) => item.id === id);
      if (!session) return;
      if (!messages.length && session.status === "open" && !session.messages.length) {
        session.messages = [{ id: uid(), role: "assistant", text: greetingFor(weekLoad(s.tasks), s.courses),
          category: "sapaan", createdAt: session.startedAt }];
      }
      if (messages.length) session.messages = messages.map((message) => {
        if (message.card?.type !== "schedule") return message;
        const accepted = message.card.blocks.every((proposed) => s.blocks.some((b) =>
          b.taskId === proposed.taskId && b.start === proposed.start && b.end === proposed.end));
        return { ...message, card: { ...message.card, accepted } };
      });
    });
  }

  async function newSession() {
    const { session, reused } = await api<{ session: SessionRow; reused: boolean }>("/chat/sessions", "POST", {});
    act((s) => {
      if (s.user?.id !== user?.id || s.sessions.some((item) => item.id === session.id)) return;
      for (const item of s.sessions) {
        if (item.status === "open" && Date.now() - +new Date(item.lastMessageAt) >= RESUME_MS) item.status = "closed";
      }
      const hello: ChatMessage = { id: uid(), role: "assistant", text: greetingFor(weekLoad(s.tasks), s.courses), category: "sapaan", createdAt: session.startedAt };
      s.sessions.push({ ...session, messages: reused ? [] : [hello] });
    });
    if (reused) await readSession(session.id);
    setActiveId(session.id);
    return session.id;
  }

  async function loadChat() {
    setNotice("");
    try {
      const result = await api<{ sessions: SessionRow[]; lockedUntil: string | null }>("/chat/sessions");
      act((s) => {
        if (s.user?.id !== user?.id) return;
        s.sessions = result.sessions.map((row) => ({ ...row, messages: [] }));
        s.chatLockUntil = result.lockedUntil;
      });
      const recent = result.sessions.find((s) => s.status === "open");
      let id = recent?.id;
      if (id) { await readSession(id); setActiveId(id); }
      else id = await newSession();
      if (!result.lockedUntil && new URLSearchParams(window.location.search).get("mulai") === "atur") {
        window.history.replaceState(null, "", "/curhat");
        await send("Tolong bantu bagi waktu task-ku minggu ini.", id);
      }
    } catch (e) { fail(e); }
  }

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [active?.messages.length, typing]);

  async function send(raw: string, sessionId = activeId) {
    const msg = raw.trim().slice(0, MAX_LEN);
    if (!msg || !sessionId || !user?.id || sending.current || changing.current || lockedUntil({ chatLockUntil })) return;
    const pending: ChatMessage = { id: uid(), role: "user", text: msg, createdAt: new Date().toISOString() };
    const showPending = (id: string, previousId?: string) => act((s) => {
      if (s.user?.id !== user.id) return;
      const previous = s.sessions.find((item) => item.id === previousId);
      if (previous) previous.messages = previous.messages.filter((m) => m.id !== pending.id);
      s.sessions.find((item) => item.id === id)?.messages.push(pending);
    });
    sending.current = true;
    setPendingMessageId(pending.id);
    setText("");
    setNotice("");
    try {
      showPending(sessionId);
      if (active?.id === sessionId && +new Date() - +new Date(active.lastMessageAt) >= RESUME_MS) {
        const previousId = sessionId;
        sessionId = await newSession();
        if (sessionId !== previousId) showPending(sessionId, previousId);
      }
      const agenda = [...blocks, ...bookings].filter((b) => +new Date(b.end) > Date.now());
      if (/atur ulang/i.test(msg)) {
        const previous = active?.messages.findLast((m) => m.card?.type === "schedule" && !m.card.accepted)?.card;
        if (previous?.type === "schedule") agenda.push(...previous.blocks.map((b) => ({ ...b, taskId: null, id: uid() })));
      }
      const changingStatus = requestedTaskStatus(msg);
      const selectedTask = changingStatus ? taskForStatusChange(msg, tasks, active?.messages ?? []) : undefined;
      const contextTasks = changingStatus ? (selectedTask ? [selectedTask] : [])
        : tasks.filter((t) => t.status !== "done").sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline)).slice(0, 100);
      const reply = await api<ChatReply>("/chat/sessions/" + sessionId + "/messages", "POST", {
        text: msg,
        context: {
          accountId: user.id,
          tasks: contextTasks.map(({ id, title, status, priority, deadline, targetAt, difficulty, estimateMinutes }) =>
            ({ id, title, status, priority, deadline, targetAt, difficulty, estimateMinutes })),
          blocks: agenda.slice(0, 200).map(({ start, end, ...slot }) => ({ start, end, taskId: "taskId" in slot ? slot.taskId : null })),
          courses: courses.map((course) => course.name),
          dailyMinutes,
          journal: selectedJournal ? { mood: selectedJournal.mood, note: sendJournalNote ? selectedJournal.content.slice(0, 600) : undefined } : undefined,
        },
      });
      let statusConflict = false;
      act((s) => {
        if (s.user?.id !== user.id) return;
        const session = s.sessions.find((item) => item.id === sessionId);
        if (!session) return;
        const index = session.messages.findIndex((m) => m.id === pending.id);
        if (index === -1) session.messages.push(...reply.messages);
        else session.messages.splice(index, 1, ...reply.messages);
        const received = reply.messages[1];
        if (received.card?.type === "task" && received.card.autoAdd) addTaskDraft(s, received.card.draft, received.id, received.createdAt);
        if (received.card?.type === "task-status") {
          const change = received.card;
          const task = s.tasks.find((item) => item.id === change.taskId);
          if (task?.status === change.from) task.status = change.to;
          else if (task?.status !== change.to) statusConflict = true;
        }
        session.lastMessageAt = reply.messages[1].createdAt;
        if (session.title === "Percakapan baru") session.title = "Percakapan Rangkul";
        if (reply.lockedUntil) {
          s.chatLockUntil = reply.lockedUntil;
          s.lastCrisisAt = reply.messages[1].createdAt;
        }
      });
      setJournalId("");
      setSendJournalNote(false);
      if (!statusConflict) reactTo(reply.category);
      if (statusConflict) setNotice("Status task sudah berubah atau task-nya sudah dihapus. Cek Task sebelum mencoba lagi.");
      else if (reply.category === "curhat" && reply.source === "local") setNotice("Model AI sedang tidak tersedia. Rangkul memakai balasan dasar.");
    } catch (e) {
      act((s) => {
        if (s.user?.id !== user.id) return;
        const session = s.sessions.find((item) => item.id === sessionId);
        if (session) session.messages = session.messages.filter((m) => m.id !== pending.id);
      });
      setText((current) => current || msg);
      fail(e);
    } finally {
      sending.current = false;
      setPendingMessageId(null);
    }
  }

  // Open once the store and account are ready; below send, which it may call (?mulai=atur).
  useEffect(() => {
    if (!ready || !user?.id || booted.current === user.id) return;
    booted.current = user.id;
    setInfo(matchMedia("(min-width: 1536px)").matches);
    void loadChat();
    // The active account is the lifecycle for the server-backed history.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user?.id]);

  function acceptSchedule(messageId: string) {
    const card = active?.messages.find((m) => m.id === messageId)?.card;
    if (card?.type !== "schedule" || card.accepted) return;
    const now = +new Date();
    const taken = [...blocks, ...bookings];
    if (card.blocks.some((b) => {
      const task = tasks.find((t) => t.id === b.taskId);
      return !task || task.status === "done" || +new Date(b.start) <= now || +new Date(b.end) > +new Date(task.deadline) ||
        taken.some((p) => +new Date(b.start) < +new Date(p.end) && +new Date(b.end) > +new Date(p.start));
    })) {
      setNotice("Jadwal atau tenggat sudah berubah. Gunakan Atur ulang jadwal untuk usulan baru.");
      return;
    }
    setNotice("");
    act((s) => {
      const current = s.sessions.find((x) => x.id === activeId)?.messages.find((x) => x.id === messageId)?.card;
      if (current?.type !== "schedule" || current.accepted) return;
      current.accepted = true;
      current.blocks.forEach((b) => s.blocks.push({ ...b, id: uid() }));
      for (const target of current.targets ?? []) {
        const task = s.tasks.find((t) => t.id === target.taskId);
        if (task && +new Date(target.at) < +new Date(task.deadline)) task.targetAt = target.at;
      }
    });
    reactTo("jadwal_diterima");
  }

  async function finish() {
    if (lock || sending.current || changing.current) return;
    const untouched = active?.status === "open" && !active.messages.some((m) => m.role === "user");
    if (untouched) return;
    changing.current = true;
    setNotice("");
    try {
      if (active?.status === "open") {
        const { summary } = await api<{ summary?: string }>("/chat/sessions/" + active.id + "/close", "POST");
        act((s) => {
          const session = s.sessions.find((x) => x.id === active.id);
          if (session) Object.assign(session, { status: "closed", summary });
        });
      }
      await newSession();
    } catch (e) { fail(e); }
    finally { changing.current = false; }
  }

  async function selectSession(id: string) {
    if (changing.current || sending.current) return;
    changing.current = true;
    setListOpen(false);
    setNotice("");
    try {
      await readSession(id);
      setActiveId(id);
    } catch (e) { fail(e); }
    finally { changing.current = false; }
  }

  async function remove(ses: ChatSession) {
    if (sending.current || changing.current || !(await ask('Hapus percakapan "' + ses.title + '"?', 'Isinya tidak bisa dikembalikan.'))) return;
    changing.current = true;
    try {
      await api("/chat/sessions/" + ses.id, "DELETE");
      act((s) => { s.sessions = s.sessions.filter((item) => item.id !== ses.id); });
      if (ses.id === activeId) {
        setActiveId(null);
        await loadChat();
      }
    } catch (e) { fail(e); }
    finally { changing.current = false; }
  }

  const lastUserCount = active?.messages.filter((m) => m.role === "user").length ?? 0;
  const replies = lastUserCount >= 2 ? QUICK_REPLIES.lanjut : QUICK_REPLIES.awal;

  const openInfo = () => (matchMedia("(min-width: 1280px)").matches ? setInfo((v) => !v) : setInfoSheet(true));
  const q = query.trim().toLowerCase();
  const shown = ordered.filter((s) =>
    (show === "all" || s.status === show) &&
    (!q || s.title.toLowerCase().includes(q) || s.messages.some((m) => m.text.toLowerCase().includes(q))));

  // The chats, as in WhatsApp on the web: Rangkul's face for how each one felt, the last line, the time.
  const chatList = (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex items-center gap-1 px-4 pb-2 pt-4">
        <h2 className="flex-1 font-display text-xl font-medium">Curhat</h2>
        <button onClick={() => { finish(); setListOpen(false); }} disabled={!!lock} className={`${plain} disabled:opacity-40`} aria-label="Percakapan baru" title="Percakapan baru"><Icon name="edit" size={20} /></button>
      </div>
      <div className="px-3">
        <label className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-sm shadow-[0_1px_1px_rgb(0_0_0/0.08)] focus-within:ring-2 focus-within:ring-pen/40">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 text-ink-soft" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari percakapan" aria-label="Cari percakapan" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-soft" />
          {query && <button onClick={() => setQuery("")} aria-label="Hapus pencarian" className="text-ink-soft hover:text-ink"><Icon name="close" size={14} /></button>}
        </label>
      </div>
      <div className="flex gap-1.5 px-3 pb-2 pt-2.5" role="group" aria-label="Saring percakapan">
        {([["all", "Semua"], ["open", "Berlangsung"], ["closed", "Selesai"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setShow(k)} aria-pressed={show === k} className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${show === k ? "bg-pen text-white" : "bg-white/80 text-ink-soft hover:text-ink"}`}>{l}</button>
        ))}
      </div>
      <ul className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-2">
        {shown.map((s) => {
          const last = s.messages.at(-1);
          const lastUser = s.messages.findLast((m) => m.role === "user");
          const face = lastUser ? feel(lastUser.text).mood : "Idle";
          const on = s.id === activeId;
          return (
            <li key={s.id} className="group relative">
              <button
                onClick={() => selectSession(s.id)}
                aria-current={on ? "true" : undefined}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${on ? "bg-pen-wash/70" : "hover:bg-ink/5"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny stills */}
                <span className="size-12 shrink-0 overflow-hidden rounded-full bg-pen-wash"><img src={still(face)} alt="" loading="lazy" className="size-full translate-y-[6%] scale-[1.7] object-cover" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate font-medium">{s.title === "Percakapan baru" ? "Rangkul" : s.title}</span>
                    <span className={`shrink-0 text-[0.7rem] ${s.status === "open" ? "font-medium text-mint-deep" : "text-ink-soft"}`}>{listTime(s.lastMessageAt)}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 pr-6 text-sm text-ink-soft">
                    {last?.role === "user" && <Icon name="seen" size={15} className="shrink-0 text-pen" />}
                    <span className="truncate">{last?.text.replace(/\s+/g, " ") ?? ""}</span>
                  </span>
                </span>
              </button>
              <button onClick={() => remove(s)} className="absolute bottom-2.5 right-3 rounded-md p-1 text-ink-soft opacity-0 hover:text-redink focus:opacity-100 group-hover:opacity-100" aria-label={`Hapus ${s.title}`}>
                <Icon name="trash" size={15} />
              </button>
            </li>
          );
        })}
        {!shown.length && <li className="px-6 py-10 text-center text-sm text-ink-soft">{q ? "Tidak ada percakapan yang cocok." : "Belum ada percakapan di sini."}</li>}
      </ul>
      <p className="flex items-center justify-center gap-1.5 border-t border-line px-4 py-2.5 text-[0.7rem] text-ink-soft"><Icon name="lock" size={11} />Percakapanmu terenkripsi</p>
    </div>
  );

  // Rangkul's info, like a chat app's contact info: its face and the mood, a calming idea, the counselor.
  const infoBody = (
    <div className="flex flex-col gap-3 p-4">
      <div className="neu-inset-sm h-44 overflow-hidden rounded-2xl [@media(max-height:760px)]:h-32"><Slime mood={mood} /></div>
      <div className="text-center">
        <p className="font-display text-lg font-medium">Rangkul</p>
        <p className="text-xs text-ink-soft">{status}</p>
      </div>
      <div className="rounded-xl bg-white/80 p-3.5 shadow-[0_1px_1px_rgb(0_0_0/0.08)]">
        <p className="font-serif text-lg leading-snug" aria-live="polite">{say}</p>
        <p className="mt-1 text-xs text-ink-soft">{heard ? `Kamu terdengar ${heard}. ` : ""}Dibaca dari kata-katamu, bukan diagnosis.</p>
        <div className="neu-inset-sm mt-3 h-2.5 overflow-hidden rounded-full p-0.5" role="meter" aria-valuemin={0} aria-valuemax={10} aria-valuenow={level} aria-label="Tingkat beban dari percakapan">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(level, 0.5) * 10}%`, background: level >= 7 ? "var(--color-redink)" : level >= 4 ? "#e0b31c" : "var(--color-mint-deep)" }} />
        </div>
        <p className="mt-1.5 text-xs text-ink-soft">
          {level >= 7 ? "Kedengarannya sangat berat. Pertimbangkan bicara dengan profesional." : level >= 4 ? "Ada beban yang terasa. Pelan-pelan saja." : "Suasana percakapan terasa cukup ringan."}
        </p>
      </div>
      <div className="rounded-xl bg-white/80 p-3.5 shadow-[0_1px_1px_rgb(0_0_0/0.08)]">
        <p className="font-medium">Coba sebentar</p>
        <ul className="mt-1.5 space-y-1 text-[0.8rem] leading-snug text-ink-soft">
          <li><Link href="/napas" className="hover:text-pen"><b className="text-ink">Napas 4-7-8.</b> Tarik 4, tahan 7, buang 8. <span className="font-medium text-pen">Latih bersama Rangkul</span></Link></li>
          <li><b className="text-ink">Grounding 5-4-3-2-1.</b> Lihat, sentuh, dengar, cium, rasakan.</li>
          <li><b className="text-ink">Pomodoro.</b> 25 menit fokus, 5 menit jeda.</li>
        </ul>
      </div>
      <div className="rounded-xl bg-white/80 p-3.5 shadow-[0_1px_1px_rgb(0_0_0/0.08)]">
        {active?.reportedAt ? (
          <p className="text-sm">Permintaanmu sudah diteruskan ke konselor. Untuk keadaan darurat, tetap hubungi hotline.</p>
        ) : (
          <>
            <p className="text-sm font-medium text-redink">Ingin ditindaklanjuti konselor?</p>
            <p className="mt-1 text-xs text-ink-soft">Isi curhat tidak ikut dibagikan.</p>
            <div className="mt-3 flex items-center gap-3">
              <Link href="/konsultasi" className={buttonVariants({ variant: "destructive", size: "sm" })}>Jadwalkan konsultasi</Link>
              <Link href="/bantuan" className="text-sm font-medium text-redink underline">Hotline</Link>
            </div>
          </>
        )}
        <p className="mt-3 border-t border-line pt-2.5 text-[0.7rem] leading-snug text-ink-soft">{DISCLAIMER}</p>
      </div>
    </div>
  );

  return (
    <div className={`${panel} -mb-8 grid h-[calc(100dvh-10.5rem)] overflow-hidden lg:mb-0 lg:h-full lg:grid-cols-[minmax(17rem,22rem)_1fr] ${info ? "xl:grid-cols-[minmax(16rem,20rem)_1fr_19rem] 2xl:grid-cols-[minmax(17rem,24rem)_1fr_21rem]" : ""}`}>
      <aside className="hidden min-h-0 lg:block" aria-label="Daftar percakapan">{chatList}</aside>

      {/* A WhatsApp-like room: on a phone it is full screen over the app's bars, like any chat app. */}
      <section className="flex min-h-0 flex-col overflow-hidden max-lg:fixed max-lg:inset-0 max-lg:z-40 lg:border-l lg:border-line" aria-label="Percakapan">
        <h1 className="sr-only">Curhat dengan Rangkul</h1>
        <header className="z-10 flex items-center gap-1 bg-background px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] shadow-[0_1px_3px_rgb(0_0_0/0.08)] sm:px-3">
          <Link href="/dashboard" className={`${plain} lg:hidden`} aria-label="Kembali ke dashboard"><Icon name="left" size={22} /></Link>
          <button onClick={openInfo} aria-expanded={info || infoSheet} className="flex min-w-0 flex-1 items-center gap-1 rounded-xl py-0.5 pr-2 transition-colors hover:bg-ink/5" title="Info Rangkul">
            {/* the contact photo: Rangkul's face, which changes with how the conversation feels */}
            {/* eslint-disable-next-line @next/next/no-img-element -- a tiny still that swaps with the mood */}
            <span className="size-10 shrink-0 overflow-hidden rounded-full bg-pen-wash"><img src={`/landing/slime/stills/${mood.toLowerCase().replaceAll("_", "-")}.webp`} alt="" className="size-full translate-y-[6%] scale-[1.7] object-cover" /></span>
            <span className="ml-1.5 block min-w-0 flex-1 text-left">
              <span className="block truncate text-base font-semibold leading-tight">Rangkul</span>
              <span className={`block truncate text-xs ${lock ? "text-redink" : typing || draft ? "text-pen" : "text-ink-soft"}`} aria-live="polite">{status}</span>
            </span>
          </button>
          <button onClick={() => setListOpen(true)} className={`${plain} lg:hidden`} aria-label="Riwayat percakapan"><Icon name="clock" size={20} /></button>
          {active?.status === "open" && !lock && <button onClick={finish} className={`${plain} lg:hidden`} aria-label="Akhiri sesi, mulai percakapan baru" title="Percakapan baru"><Icon name="edit" size={20} /></button>}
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
            const taskCard = m.card?.type === "task" ? m.card : null;
            const taskSaved = taskCard && tasks.some((task) => task.id === m.id);
            const move = m.card?.type === "task-status" ? m.card : null;
            const statusSaved = move && tasks.some((task) => task.id === move.taskId && task.status === move.to);
            return (
              <div key={m.id} className={first ? "pt-3" : "pt-0.5"}>
                {newDay && <p className="mx-auto mb-3 w-fit rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-ink-soft shadow-sm">{dayLabel(m.createdAt)}</p>}
                <div className={mine ? "flex justify-end" : "flex"}>
                  <div className={`max-w-[85%] sm:max-w-[70%] ${m.card ? "w-full" : ""}`}>
                    <div className={`bubble ${mine ? "bg-[#dde4ff]" : "bg-white"} ${first ? (mine ? "bubble-out rounded-tr-none" : "bubble-in rounded-tl-none") : ""}`}>
                      {mine ? m.text : assistantText(m.text)}
                      <span className="float-right ml-3 mt-2 flex translate-y-1 items-center gap-0.5 text-[0.68rem] leading-none text-ink-soft">
                        {fmtTime(m.createdAt)}{mine && m.id !== pendingMessageId && <Icon name="seen" size={16} className="text-pen" aria-label="Dibaca" />}
                      </span>
                    </div>
                    {m.card?.type === "crisis" && <div className="mt-2 space-y-3"><CrisisCard /><NearbyHelp campus={user?.campus} /></div>}
                    {statusSaved && (
                      <p className="mt-1 flex items-center gap-1.5 px-1 text-xs font-medium text-mint-deep"><Icon name="check" size={14} /> Status tersimpan. <Link href="/tugas" className="underline">Lihat Task</Link></p>
                    )}
                    {taskCard && (
                      <div className="mt-1 rounded-xl bg-white p-4 shadow-sm">
                        <p className="font-display font-medium">{taskCard.draft.title}</p>
                        <p className="mt-1 text-sm text-ink-soft">{[
                          taskCard.draft.courseName,
                          taskCard.draft.deadline ? `Tenggat ${fmtDate(taskCard.draft.deadline)} ${fmtTime(taskCard.draft.deadline)}` : "Tenggat belum disebut",
                          taskCard.draft.difficulty ? `Kesulitan ${taskCard.draft.difficulty}` : null,
                          taskCard.draft.estimateMinutes ? `±${taskCard.draft.estimateMinutes} menit` : null,
                        ].filter(Boolean).join(" · ")}</p>
                        {taskCard.draft.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{taskCard.draft.description}</p>}
                        {taskSaved ? (
                          <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-mint-deep"><Icon name="check" size={18} /> Masuk ke Task. <Link href="/tugas" className="underline">Lihat atau ubah</Link></p>
                        ) : taskCard.draft.deadline && (
                          <Button className="mt-3" size="sm" onClick={() => act((s) => {
                            if (s.user?.id && s.user.id === user?.id) addTaskDraft(s, taskCard.draft, m.id);
                          })}>Tambahkan ke Task</Button>
                        )}
                      </div>
                    )}
                    {m.card?.type === "schedule" && (
                      <div className="mt-1 rounded-xl bg-white p-4 shadow-[0_1px_1px_rgb(0_0_0/0.12)]">
                        <p className="font-display font-medium">Usulan blok belajar</p>
                        <ul className="mt-2 space-y-1.5">
                          {m.card.blocks.map((b, i) => (
                            <li key={i} className="flex items-center gap-3 rounded-lg bg-[#f3f0ea] px-3 py-2 text-sm">
                              <span className="shrink-0 font-medium capitalize tabular-nums">{fmtDayShort(b.start)} {fmtTime(b.start)}–{fmtTime(b.end)}</span>
                              <span className="truncate">{b.title}</span>
                            </li>
                          ))}
                        </ul>
                        {!!m.card.targets?.length && (
                          <div className="mt-3 text-sm text-ink-soft">
                            <p className="font-medium">Target selesai pribadi</p>
                            <ul className="mt-1 space-y-1">
                              {m.card.targets.map((target) => <li key={target.taskId}>{target.title} · {fmtDate(target.at)} {fmtTime(target.at)}</li>)}
                            </ul>
                          </div>
                        )}
                        {m.card.accepted ? (
                          <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-mint-deep"><Icon name="check" size={18} /> Masuk ke kalender. <Link href="/tugas?view=kalender" className="underline">Lihat</Link></p>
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
            <div className={`mt-3 rounded-xl bg-white p-4 shadow-sm ${info ? "xl:hidden" : ""}`}>
              <p className="font-medium text-redink">Kedengarannya sangat berat. Mau konselor menghubungimu?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link href="/konsultasi" className={buttonVariants({ variant: "destructive", size: "sm" })}>Jadwalkan konsultasi</Link>
                <Link href="/bantuan" className={buttonVariants({ variant: "outline", size: "sm" })}>Lihat hotline</Link>
              </div>
            </div>
          )}
          {active?.reportedAt && <p className={`mx-auto mt-3 w-fit rounded-lg bg-white/90 px-3 py-1.5 text-center text-xs text-mint-deep shadow-sm ${info ? "xl:hidden" : ""}`}>Konselor sudah dikabari dan akan meninjau.</p>}
          {active?.status === "closed" && (
            <p className="mx-auto mt-3 max-w-sm rounded-lg bg-white/90 px-3 py-2 text-center text-xs text-ink-soft shadow-sm">Sesi ini sudah selesai. {active.summary}</p>
          )}
          <div ref={endRef} />
        </div>

        {notice && <p role="status" className="px-4 pb-2 text-sm text-ink-soft">{notice}{!activeId && user?.id &&
          <button className="ml-2 underline" onClick={loadChat}>Coba lagi</button>}</p>}
        {ready && !user?.id && <p className="px-4 pb-3 text-sm text-ink-soft">Untuk memakai AI, <Link href="/masuk?lanjut=/curhat" className="underline">masuk</Link> atau <Link href="/daftar" className="underline">daftar akun</Link>.</p>}
        {lock ? (
          <div className="px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:px-5" role="status">
            <div className="rounded-2xl bg-redink-wash p-4 shadow-sm">
              <p className="flex items-center gap-2 font-medium text-redink"><Icon name="lock" size={18} /> Percakapan dijeda demi keamananmu</p>
              <p className="mt-1 text-sm text-ink/80">
                Yang kamu rasakan sekarang perlu didampingi manusia, bukan AI. Hubungi layanan di atas atau cari bantuan terdekat.
                Rangkul bisa dipakai lagi pukul {fmtTime(lock.toISOString())}.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/bantuan" className={buttonVariants({ variant: "destructive", size: "sm" })}>Bantuan terdekat</Link>
                <Link href="/konsultasi" className={buttonVariants({ variant: "outline", size: "sm" })}>Jadwalkan konsultasi</Link>
              </div>
            </div>
          </div>
        ) : active?.status === "open" && (
          <div className="relative px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-3">
            {/* Rangkul's own frame above the chat's controls, so neither it nor the quick replies get cropped: its
                face reads along as you write, thinks while it replies, reacts to the topic of its reply, then
                holds how you feel, and its line says so. Hidden while "Info Rangkul" shows the big one. */}
            <div className={`mb-2 flex items-center gap-3 rounded-2xl bg-white/75 p-1.5 pr-3.5 shadow-[0_1px_2px_rgb(0_0_0/0.1)] ${info ? "xl:hidden" : ""}`}>
              <span className="size-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-pen-wash/60">
                <Slime mood={mood} greet={false} zoom={1.7} lift={0.02} label={`Rangkul, ${heard ? `merasa kamu ${heard}` : "mendengarkan"}`} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.7rem] font-medium text-ink-soft">{heard ? `Rangkul merasa kamu ${heard}` : `Rangkul ${status}`}</span>
                <span key={say} className="mt-0.5 line-clamp-2 block text-sm leading-snug text-ink animate-in fade-in duration-300">{say}</span>
              </span>
            </div>
            {!typing && (
              <div className="no-scrollbar -mx-2 mb-2 flex gap-2 overflow-x-auto px-2 py-0.5 [mask-image:linear-gradient(to_right,black_88%,transparent)] sm:-mx-3 sm:px-3">
                {replies.map((r) => (
                  <button key={r} onClick={() => send(r)} className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-pen shadow-[0_1px_1px_rgb(0_0_0/0.12)] transition-colors hover:bg-pen-wash">{r}</button>
                ))}
              </div>
            )}
            <details className="mb-2 rounded-xl bg-white/85 px-3 py-2 text-xs text-ink-soft">
              <summary className="cursor-pointer font-medium text-pen">Preferensi jadwal dan jurnal{selectedJournal ? " · jurnal dipilih" : ""}</summary>
              <div className="mt-2 flex flex-wrap items-end gap-3">
                <label className="grid gap-1">
                  Batas belajar per hari
                  <NativeSelect size="sm" className="w-36" disabled={typing} value={dailyMinutes} onChange={(e) => setDailyMinutes(Number(e.target.value))}>
                    {[45, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} menit</option>)}
                  </NativeSelect>
                </label>
                <label className="grid gap-1">
                  Jurnal untuk balasan berikutnya
                  <NativeSelect size="sm" className="w-64 max-w-full" disabled={typing} value={journalId} onChange={(e) => { setJournalId(e.target.value); setSendJournalNote(false); }}>
                    <option value="">Jangan bagikan jurnal</option>
                    {journals.slice().sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).map((entry) => (
                      <option key={entry.id} value={entry.id}>{fmtDate(entry.createdAt)}, {fmtTime(entry.createdAt)} · {moodOf(entry.mood)?.label ?? entry.mood}</option>
                    ))}
                  </NativeSelect>
                </label>
                {selectedJournal && (
                  <label className="flex items-center gap-1.5 pb-1.5">
                    <input type="checkbox" disabled={typing} checked={sendJournalNote} onChange={(e) => setSendJournalNote(e.target.checked)} className="accent-pen" />
                    Sertakan isi catatan ke AI (maks. 600 karakter)
                  </label>
                )}
              </div>
              {selectedJournal && <p className="mt-2">Mood jurnal ini dikirim ke AI untuk satu balasan Curhat atau usulan jadwal.</p>}
            </details>
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-end gap-1.5">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
                rows={1}
                maxLength={MAX_LEN}
                placeholder="Tulis apa yang kamu rasakan..."
                aria-label="Pesan"
                className="field-sizing-content max-h-36 min-h-12 min-w-0 flex-1 resize-none rounded-3xl bg-white px-4 py-3 text-[0.95rem] leading-snug shadow-[0_1px_1px_rgb(0_0_0/0.12)] outline-none placeholder:text-ink-soft focus-visible:ring-2 focus-visible:ring-pen/40"
              />
              <button disabled={!text.trim() || typing} aria-label="Kirim" className="grid size-12 shrink-0 place-items-center rounded-full bg-pen text-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-[opacity,transform] active:scale-95 disabled:opacity-60">
                <Icon name="send" size={20} />
              </button>
            </form>
          </div>
        )}
        </div>
      </section>

      {info && (
        <aside className="no-scrollbar hidden min-h-0 overflow-y-auto border-l border-line bg-background xl:block" aria-label="Info Rangkul">
          <div className="sticky top-0 z-10 flex items-center gap-2 bg-background px-3 py-2.5 shadow-[0_1px_3px_rgb(0_0_0/0.06)]">
            <button onClick={() => setInfo(false)} className={plain} aria-label="Tutup info"><Icon name="close" size={18} /></button>
            <p className="font-medium">Info Rangkul</p>
          </div>
          {infoBody}
        </aside>
      )}
      <Sheet open={infoSheet} onOpenChange={setInfoSheet}>
        <SheetContent side="right" className="no-scrollbar w-[88%] max-w-sm overflow-y-auto p-0 pt-10">
          <SheetTitle className="sr-only">Info Rangkul</SheetTitle>
          <SheetDescription className="sr-only">Suasana percakapan, latihan singkat, dan konselor</SheetDescription>
          {infoBody}
        </SheetContent>
      </Sheet>

      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetContent side="left" className="w-[88%] max-w-sm p-0 pt-10">
          <SheetTitle className="sr-only">Riwayat percakapan</SheetTitle>
          <SheetDescription className="sr-only">Pilih atau mulai percakapan</SheetDescription>
          {chatList}
        </SheetContent>
      </Sheet>
    </div>
  );
}
