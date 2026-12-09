import type { ChatCard, ChatMessage } from "../types";
import { decryptText, encryptText } from "./crypto";

const CARD_PREFIX = "\u0000rangkul-card:";

export function sealMessage(text: string, card?: ChatCard) {
  return encryptText(card ? CARD_PREFIX + JSON.stringify({ text, card }) : text);
}

export function chatMessage(row: {
  id: string;
  role: ChatMessage["role"];
  contentEnc: string;
  category: string | null;
  createdAt: Date;
}): ChatMessage & { content: string } {
  const plain = decryptText(row.contentEnc);
  const { text, card } = plain.startsWith(CARD_PREFIX)
    ? JSON.parse(plain.slice(CARD_PREFIX.length)) as { text: string; card: ChatCard }
    : { text: plain, card: row.role === "assistant" && row.category === "krisis" ? { type: "crisis" as const } : undefined };
  return { id: row.id, role: row.role, text, content: text, card, category: (row.category ?? undefined) as ChatMessage["category"],
    createdAt: row.createdAt.toISOString() };
}
