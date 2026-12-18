// Fixed copy and labels of the interface. Everything about the user comes from the API (lib/store).
import type { Mood, UserStatus } from "./types";

export const MOODS: { key: Mood; label: string; score: number; color: string }[] = [
  { key: "cerah", label: "Cerah", score: 5, color: "#f5e663" },
  { key: "tenang", label: "Tenang", score: 4, color: "#bfe6d3" },
  { key: "biasa", label: "Biasa saja", score: 3, color: "#dfe3ee" },
  { key: "lelah", label: "Lelah", score: 2, color: "#c9cff5" },
  { key: "berat", label: "Berat", score: 1, color: "#f4c3b9" },
];
export const moodOf = (m: Mood) => MOODS.find((x) => x.key === m)!;

/** The app's standing disclaimer, shown on the splash, in curhat, on sign-up and in the footer. */
export const DISCLAIMER = "Rangkul bukan aplikasi tenaga profesional. Rangkul adalah jembatan penghubung ke bantuan profesional.";

export const PROMPTS = [
  "Apa satu hal yang berjalan baik hari ini?",
  "Task mana yang paling bikin kepikiran, dan kenapa?",
  "Kalau besok boleh ringan, apa yang mau kamu lepas?",
  "Siapa yang membuatmu merasa ditemani minggu ini?",
];
export const todayPrompt = () => PROMPTS[new Date().getDate() % PROMPTS.length];

/** Suggestions in the task forms after the user's own subjects, for school and college students alike. */
export const STATUS_LABEL: Record<UserStatus, string> = { pelajar: "Pelajar", mahasiswa: "Mahasiswa", umum: "Umum" };

export const SUBJECT_IDEAS = ["Matematika", "Bahasa Indonesia", "Bahasa Inggris", "IPA", "IPS", "Organisasi", "Ekskul", "Les", "Pekerjaan", "Proyek", "Rumah", "Pribadi"];
