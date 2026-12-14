import type { ChatMessage, TaskStatus } from "./types";

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", doing: "Doing", done: "Done" };

const ACTION = "pindah(?:kan|in)?|geser|ubah|ganti|kembali(?:kan)?|balik(?:kan|in)?|tandai|jadikan|set";
const DESTINATION = "to[\\s_-]*do|belum (?:mulai|dikerjakan)|doing|in progress|sedang dikerjakan|done|selesai|beres";
const MOVE = new RegExp(`\\b(?:${ACTION})\\b[^.!?\\n]{0,160}?\\b(?:ke|jadi|menjadi|sebagai)\\s+(${DESTINATION})\\b`, "i");
const MARK = new RegExp(`\\b(?:tandai|jadikan|set)\\b[^.!?\\n]{0,160}?\\b(${DESTINATION})(?:\\s+(?:ya|dong|deh))?\\s*[.!?]?$`, "i");
const INDIRECT = new RegExp(`\\b(?:jangan|tidak perlu|(?:gak|nggak|tidak) usah|cara|contoh)\\s+(?:(?:langsung|dulu)\\s+)?(?:${ACTION})\\b`, "i");
const BARE_REFERENCE = new RegExp(`\\b(?:${ACTION})\\s+(?:(?:status\\s+)?(?:tugas|task)\\s+)?(?:ke|dari|yang|jadi|menjadi|sebagai)\\b`, "i");
const STATUS_OPTIONS = new RegExp(`\\b(?:${DESTINATION})\\s+atau\\s+(?:${DESTINATION})\\b`, "i");
const REFERENCE = /\b(?:itu|ini|tadi|tugasnya|task-?nya|yang (?:masih|lagi|sedang|sudah|udah))\b/i;
const ORIGINAL = new RegExp(`\\b(?:dari|masih|udah|sudah|lagi)\\s+(${DESTINATION})\\b`, "i");

function statusOf(text: string): TaskStatus {
  if (/^(?:to[\s_-]*do|belum )/i.test(text)) return "todo";
  if (/^(?:doing|in progress|sedang dikerjakan)$/i.test(text)) return "doing";
  return "done";
}

export function requestedTaskStatus(text: string): TaskStatus | null {
  const plain = text.replace(/\*\*/g, "").trim();
  if (INDIRECT.test(plain) || STATUS_OPTIONS.test(plain) ||
    /^(?:misalnya|contohnya|bagaimana cara|gimana cara|(?:kalau|jika)\s+(?:aku|saya|kita))\b/i.test(plain)) return null;
  const match = MOVE.exec(plain) ?? MARK.exec(plain);
  return match ? statusOf(match[1]) : null;
}

type StatusTask = { id: string; title: string; status: string };
const words = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function namedTasks<T extends StatusTask>(text: string, tasks: T[]): T[] {
  const quoted = Array.from(text.matchAll(/"([^"]+)"|“([^”]+)”/g), (match) => words(match[1] ?? match[2]));
  const exact = tasks.filter((task) => quoted.includes(words(task.title)));
  if (exact.length) return exact;
  const spoken = ` ${words(text)} `;
  return tasks.filter((task) => {
    const title = words(task.title);
    return title.length >= 3 && !/^(?:tugas|task|to do|todo|doing|done|selesai)$/.test(title) && spoken.includes(` ${title} `);
  });
}

export function taskForStatusChange<T extends StatusTask>(text: string, tasks: T[], recent: ChatMessage[]): T | undefined {
  const named = namedTasks(text, tasks);
  if (named.length) return named.length === 1 ? named[0] : undefined;
  const shortName = /\b(?:tugas|task)\s+(?!itu\b|ini\b|tadi\b|tersebut\b|yang\b|dari\b|ke\b|jadi\b)(.+?)\s+(?:dari|ke|jadi|menjadi|sebagai)\b/i.exec(text)?.[1];
  if (shortName) {
    const title = words(shortName);
    const matching = title ? tasks.filter((task) => ` ${words(task.title)} `.includes(` ${title} `)) : [];
    return matching.length === 1 ? matching[0] : undefined;
  }
  if (!REFERENCE.test(text) && !BARE_REFERENCE.test(text)) return undefined;

  const original = ORIGINAL.exec(text.replace(/\*\*/g, ""));
  const from = original ? statusOf(original[1]) : undefined;
  const candidates = from ? tasks.filter((task) => task.status === from) : tasks;
  for (const message of [...recent].reverse()) {
    const card = message.card;
    const ids = card?.type === "task-status" ? [card.taskId]
      : card?.type === "task" ? [message.id]
      : card?.type === "schedule" ? card.blocks.flatMap((block) => block.taskId ? [block.taskId] : []) : [];
    const linked = tasks.filter((task) => ids.includes(task.id));
    const matches = linked.length ? linked : namedTasks(message.text, tasks);
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      const filtered = matches.filter((task) => task.status === from);
      return filtered.length === 1 ? filtered[0] : undefined;
    }
  }
  return from && candidates.length === 1 ? candidates[0] : undefined;
}
