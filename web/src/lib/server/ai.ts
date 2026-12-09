// Server-only AI wiring (stage 5). Crisis + lock run before this (messages route).
// Order: deterministic classify -> SQL context -> Kimi/OpenAI-compatible call -> stub fallback.
// Never throws: missing key or provider error falls back to stub so contract stays 201.
import { weekScore } from "./schedule";

export type AICategory = "curhat" | "atur_tugas" | "tambah_tugas" | "di_luar_topik";
export interface AIContext {
  tasks: { id: string; title: string; status: string; deadline: Date | string; priority?: string }[];
  blocks: { start: Date | string; end: Date | string }[];
  courses: { id: string; name: string }[];
  recent: string[];
  proposed?: { title: string; start: Date | string }[];
}
export interface AIReply { category: AICategory; text: string }

const OFF_TOPIC = /\b(kode|coding|ngoding|codingan|script|debug|sql|python|javascript|kerjain|kerjakan|buatin|buatkan|tuliskan|esai|essay|makalah|jawab(?:an)? soal|kunci jawaban|diagnos\w*|obat|resep|dosis)\b/i;
const IDENTITY = /\b(kamu siapa|siapa kamu|kamu (?:itu )?(?:psikolog|manusia|robot|ai|bot)|apa itu rangkul)\b/i;
const PLAN = /\b(bagi waktu|bagi(?:in)? waktunya|atur(?:in)? (?:jadwal|waktu)|jadwal(?:in)?|keteteran|numpuk|menumpuk|deadline|pomodoro|time ?block|prioritas)\b/i;
const ADD = /\b(tambah(?:in|kan)? tugas|ada tugas baru|catat(?:in|kan)? tugas)\b/i;

export function classify(text: string): AICategory | null {
  if (IDENTITY.test(text)) return "di_luar_topik";
  if (OFF_TOPIC.test(text) && !PLAN.test(text)) return "di_luar_topik";
  if (ADD.test(text)) return "tambah_tugas";
  if (PLAN.test(text)) return "atur_tugas";
  return null; // ambiguous -> let LLM decide, default curhat
}

const STUB_CURHAT =
  "Aku dengar kamu. Boleh ceritakan lebih banyak, apa yang paling terasa sekarang?";

function stub(text: string): AIReply {
  const c = classify(text);
  if (c === "di_luar_topik")
    return {
      category: c,
      text: "Yang itu di luar hal yang bisa kubantu. Aku tidak mengerjakan tugas, menulis kode, atau memberi saran medis. Tapi kalau tugas itu bikin kamu tertekan, ceritakan saja, atau minta aku bantu membagi waktunya.",
    };
  if (c === "tambah_tugas")
    return {
      category: c,
      text: "Siap. Buka menu Tugas lalu pilih \"Tempel pengumuman\". Tempel teks dari dosen atau grup, nanti aku ubah jadi tugas dan kamu tinggal memeriksanya sebelum disimpan.",
    };
  if (c === "atur_tugas") return { category: c, text: STUB_CURHAT };
  return { category: "curhat", text: STUB_CURHAT };
}

function contextLine(ctx: AIContext): string {
  const load = weekScore(
    ctx.tasks.map((t) => ({ id: t.id, title: t.title, status: t.status, deadline: t.deadline })),
  );
  const open = ctx.tasks.filter((t) => t.status !== "done").length;
  const lines = [`Beban minggu ini: ${load.level} (skor ${load.score}), ${open} tugas terbuka.`];
  const upcoming = ctx.tasks
    .filter((t) => t.status !== "done")
    .sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
    .slice(0, 5)
    .map((t) => `- ${t.title} (tenggat ${new Date(t.deadline).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})`);
  if (upcoming.length) lines.push(`Tugas terdekat:\n${upcoming.join("\n")}`);
  if (ctx.proposed?.length)
    lines.push(
      `Usulan blok (sudah dihitung server, sampaikan apa adanya):\n${ctx.proposed.map((b) => `- ${b.title}: ${new Date(b.start).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}`).join("\n")}`,
    );
  if (ctx.recent.length) lines.push(`Pesan terakhir user:\n${ctx.recent.slice(-5).map((m) => `- ${m.slice(0, 200)}`).join("\n")}`);
  return lines.join("\n");
}

const SYSTEM = `Kamu Rangkul, asisten AI pendamping mahasiswa (Indonesia, hangat, tidak menghakimi).
Bukan psikolog, bukan manusia. Jangan memberi diagnosis, obat, dosis, atau vonis kondisi mental.
Jangan mengerjakan tugas, menulis kode/esai, atau menjawab soal.
Kalau diminta hal di luar itu, tolak singkat lalu arahkan ke curhat atau bagi waktu.
Maksimal ~120 kata, satu saran kecil yang bisa dilakukan malam ini. Bahasa Indonesia santai.`;

async function callChat(model: string, system: string, user: string, timeoutMs = 20000): Promise<string | null> {
  const base = (process.env.AI_BASE_URL ?? "").replace(/\/+$/, "");
  const key = process.env.AI_API_KEY ?? "";
  if (!base || !key || key === "change-me") return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.7,
        max_tokens: 400,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as {
      choices?: { message?: { content?: string } }[];
    } | null;
    const text = json?.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function replyAI(text: string, ctx: AIContext): Promise<AIReply> {
  const fast = classify(text);
  if (fast === "di_luar_topik" || fast === "tambah_tugas") return stub(text);
  const model = process.env.AI_MODEL || "kimi-k2";
  const fallback = process.env.AI_FALLBACK_MODEL || "";
  const user = `${contextLine(ctx)}\n\nPesan user: ${text.slice(0, 1000)}${fast === "atur_tugas" ? "\nUser minta bantuan bagi waktu. Jelaskan usulan blok di atas dengan pomodoro 90 menit/25 menit jeda." : "\nTemani user bercerita, validasi perasaan, tutup dengan satu pertanyaan lanjutan atau tawaran bagi waktu bila bebannya sedang/berat."}`;
  let out = await callChat(model, SYSTEM, user);
  if (!out && fallback && fallback !== model) out = await callChat(fallback, SYSTEM, user);
  if (!out) return stub(text);
  return { category: fast ?? "curhat", text: out.slice(0, 1000) };
}
