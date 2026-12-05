// What the Rangkul slime shows back: a reading of the student's own words, never a diagnosis.
// Clip names match public/models/rangkul-slime.glb. Order matters: crisis, then negation, then the
// heavier feelings before the lighter ones, so "capek tapi lega" still gets looked after.
import { isCrisis } from "./crisis.ts";

export type SlimeMood =
  | "Idle" | "Greet" | "Listening" | "Thinking" | "Happy" | "Excited" | "Love" | "Shy" | "Sad"
  | "Empathy" | "Worried" | "Surprised" | "Sleepy" | "Calm_Breathing" | "Celebrate"
  | "Nod" | "Hug" | "Wave_Bye" | "Reading" | "Wink" | "Dance" | "Yawn" | "Calm_Box_Breathing";

export interface Feeling { mood: SlimeMood; heard: string; line: string }

const RULES: [RegExp, Feeling][] = [
  [/\b(lulus|sidang (?:selesai|lancar)|diterima|keterima|juara|menang|wisuda|nilai(?:ku)? (?:a|bagus)|ipk(?:ku)? naik)\b/, { mood: "Celebrate", heard: "kabar baik", line: "Selamat! Aku ikut senang banget." }],
  [/\b(cemas|takut|panik|deg-?degan|khawatir|overthink\w*|gelisah|was-?was)\b/, { mood: "Calm_Breathing", heard: "cemas", line: "Tarik napas bareng aku, pelan-pelan." }],
  [/\b(peluk|pelukan|dipeluk|butuh teman)\b/, { mood: "Hug", heard: "butuh dipeluk", line: "Sini, aku peluk dulu." }],
  [/\b(sedih|nangis|menangis|kecewa|kesepian|sendirian|hampa|galau|patah hati|putus asa)\b/, { mood: "Empathy", heard: "sedih", line: "Aku di sini, nggak ke mana-mana." }],
  [/\b(ngantuk|nguap|menguap)\b/, { mood: "Yawn", heard: "mengantuk", line: "Hoahm... tidur dulu, tugasnya nunggu besok." }],
  [/\b(capek|cape|lelah|kurang tidur|begadang|burn ?out|letih|tepar)\b/, { mood: "Sleepy", heard: "lelah", line: "Kamu sudah berusaha. Boleh kok istirahat." }],
  [/\b(stres|stress|pusing|kesal|kesel|marah|bete|frustrasi|numpuk|menumpuk|keteteran|deadline)\b/, { mood: "Worried", heard: "tertekan", line: "Berat ya. Kita urai satu-satu." }],
  [/\b(makasih|terima ?kasih|thanks|thank you|sayang)\b/, { mood: "Love", heard: "berterima kasih", line: "Sama-sama. Aku senang menemanimu." }],
  [/\b(lucu|gemes|gemas|imut|pinter|pintar)\b/, { mood: "Shy", heard: "memuji", line: "Ih, jadi malu." }],
  [/\b(semangat|gak sabar|nggak sabar|ga sabar|excited|asik|asyik|seru)\b/, { mood: "Excited", heard: "bersemangat", line: "Ayo! Aku ikut semangat." }],
  [/\b(yay|hore+|joget|wkwk\w*|haha\w*)\b/, { mood: "Dance", heard: "gembira", line: "Ayo joget dulu!" }],
  [/\b(rahasia|hehe\w*|ssst)\b/, { mood: "Wink", heard: "iseng", line: "Rahasiamu aman sama aku." }],
  [/\b(senang|seneng|bahagia|lega|tenang|lebih baik|berhasil|akhirnya)\b/, { mood: "Happy", heard: "lega", line: "Ikut senang dengarnya." }],
  [/\b(hah|wow|kaget|astaga|beneran)\b/, { mood: "Surprised", heard: "terkejut", line: "Hah, serius?" }],
  [/^\s*(halo|hai|hi|hello|hey|selamat (?:pagi|siang|sore|malam)|pagi|siang|sore)\b/, { mood: "Greet", heard: "menyapa", line: "Hai! Cerita apa hari ini?" }],
];
const NEGATED = /\b(tidak|tak|gak|ga|nggak|enggak|engga|kurang|belum|bukan)\s+(?:\w+\s+)?(senang|seneng|bahagia|lega|tenang|baik|semangat|berhasil|lulus|diterima|keterima)\b/;

export const NEUTRAL: Feeling = { mood: "Idle", heard: "", line: "Aku siap mendengarkan." };

export function feel(text: string): Feeling {
  const t = text.toLowerCase();
  if (!t.trim()) return NEUTRAL;
  if (isCrisis(text)) return { mood: "Worried", heard: "sangat berat", line: "Aku khawatir. Kamu tidak sendirian." };
  if (NEGATED.test(t)) return { mood: "Empathy", heard: "sedang tidak baik", line: "Nggak apa-apa merasa begitu." };
  for (const [re, f] of RULES) if (re.test(t)) return f;
  return { mood: "Listening", heard: "", line: "Aku dengar. Ceritakan lagi?" };
}

/** The slime's answer to the mood a student taps on the dashboard. */
export const MOOD_REACTION: Record<"cerah" | "tenang" | "biasa" | "lelah" | "berat", Feeling> = {
  cerah: { mood: "Excited", heard: "cerah", line: "Hari yang cerah! Pakai energinya buat satu tugas, yuk." },
  tenang: { mood: "Calm_Breathing", heard: "tenang", line: "Tenang itu enak. Pertahankan ritmenya." },
  biasa: { mood: "Idle", heard: "biasa saja", line: "Hari biasa juga boleh. Aku tetap di sini." },
  lelah: { mood: "Sleepy", heard: "lelah", line: "Kamu capek. Satu tugas kecil saja, lalu istirahat." },
  berat: { mood: "Empathy", heard: "berat", line: "Hari ini berat ya. Mau cerita ke aku?" },
};
