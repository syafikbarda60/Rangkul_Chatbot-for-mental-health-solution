// Shapes the pages work with; lib/store maps the API rows to them.
export type TaskStatus = "todo" | "doing" | "done";
export type Priority = "rendah" | "sedang" | "tinggi";
export type Difficulty = "ringan" | "sedang" | "berat";
export type Mood = "cerah" | "tenang" | "biasa" | "lelah" | "berat";

export type UserStatus = "pelajar" | "mahasiswa" | "umum";
export interface User { id?: string; name: string; email: string; campus?: string; status?: UserStatus; consentAt: string }
export interface Course { id: string; name: string; color: string }
export interface Task {
  id: string;
  courseId: string | null;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  deadline: string; // ISO
  targetAt?: string;
  difficulty?: Difficulty;
  estimateMinutes?: number;
  source: "manual" | "ai";
  createdAt: string;
}
export interface ScheduleBlock { id: string; taskId: string | null; title: string; start: string; end: string; createdBy: "user" | "ai"; auto?: boolean }
export interface Journal { id: string; content: string; mood: Mood; createdAt: string }
export interface TaskDraft {
  title: string;
  courseName: string | null;
  deadline: string | null;
  priority: Priority;
  description: string;
  difficulty?: Difficulty;
  estimateMinutes?: number;
}
export type TaskTarget = { taskId: string; title: string; at: string };

export type ChatCard =
  | { type: "crisis" }
  | { type: "schedule"; blocks: Omit<ScheduleBlock, "id">[]; accepted: boolean; targets?: TaskTarget[] }
  | { type: "task"; draft: TaskDraft; autoAdd: boolean }
  | { type: "task-status"; taskId: string; from: TaskStatus; to: TaskStatus };
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  category?: "curhat" | "atur_tugas" | "tambah_tugas" | "ubah_status_tugas" | "di_luar_topik" | "krisis" | "sapaan";
  card?: ChatCard;
  createdAt: string;
}
export interface ChatSession {
  id: string;
  title: string;
  status: "open" | "closed";
  startedAt: string;
  lastMessageAt: string;
  messages: ChatMessage[];
  reportedAt?: string; // "Kabari konselor": user asked the team to follow up
  summary?: string;
}

export interface Hotline { name: string; phone: string; description: string }
/** One place with clinical psychology services, from IPK Indonesia's directory (GET /api/help). */
export interface HelpService { id: string; name: string; kind: "rumah_sakit" | "puskesmas" | "klinik" | "biro" | "lainnya"; address: string | null; phone: string | null; mapsUrl: string | null; lat: number | null; lng: number | null }
export interface HelpCity { slug: string; name: string; province: string; psychologists: number; lat: number | null; lng: number | null; sourceUrl: string; checkedAt: string; services: HelpService[] }
export interface Assessment { id: string; code: "PHQ-9" | "GAD-7"; score: number; level: string; createdAt: string }
