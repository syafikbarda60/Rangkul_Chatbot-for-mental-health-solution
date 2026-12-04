// Self-check questionnaires. PHQ-9 and GAD-7 are free to use; wording below is our own Indonesian rendering.
export const OPTIONS = ["Tidak sama sekali", "Beberapa hari", "Lebih dari separuh hari", "Hampir setiap hari"];

export const INSTRUMENTS = {
  "PHQ-9": {
    name: "Cek suasana hati",
    about: "9 pertanyaan tentang suasana hati dan minat selama dua minggu terakhir (PHQ-9).",
    questions: [
      "Kurang tertarik atau kurang senang saat melakukan sesuatu",
      "Merasa murung, sedih, atau putus asa",
      "Sulit tidur, sering terbangun, atau justru tidur terlalu banyak",
      "Merasa lelah atau kurang bertenaga",
      "Nafsu makan berkurang atau makan berlebihan",
      "Merasa buruk tentang diri sendiri, merasa gagal, atau mengecewakan diri dan keluarga",
      "Sulit berkonsentrasi, misalnya saat membaca materi atau menonton",
      "Bergerak atau berbicara sangat lambat, atau sebaliknya gelisah sampai sulit diam",
      "Terpikir lebih baik mati atau ingin menyakiti diri sendiri",
    ],
    levels: [
      { max: 4, label: "Minimal", note: "Suasana hatimu tampak cukup stabil. Tetap jaga rutinitas yang membantumu." },
      { max: 9, label: "Ringan", note: "Ada tanda suasana hati menurun. Menulis jurnal dan istirahat cukup bisa membantu." },
      { max: 14, label: "Sedang", note: "Bebanmu terasa nyata. Pertimbangkan bercerita ke konselor." },
      { max: 19, label: "Cukup berat", note: "Sebaiknya bicarakan dengan psikolog atau konselor dalam waktu dekat." },
      { max: 27, label: "Berat", note: "Kami sarankan kamu segera menjadwalkan sesi dengan psikolog." },
    ],
    riskItem: 8, // index of the self-harm question: any answer above 0 shows crisis help
  },
  "GAD-7": {
    name: "Cek kecemasan",
    about: "7 pertanyaan tentang rasa cemas dan khawatir selama dua minggu terakhir (GAD-7).",
    questions: [
      "Merasa gugup, cemas, atau tegang",
      "Tidak bisa menghentikan atau mengendalikan rasa khawatir",
      "Terlalu khawatir tentang banyak hal",
      "Sulit untuk bersantai",
      "Sangat gelisah sampai sulit duduk diam",
      "Mudah kesal atau tersinggung",
      "Merasa takut seolah sesuatu yang buruk akan terjadi",
    ],
    levels: [
      { max: 4, label: "Minimal", note: "Rasa cemasmu tampak terkendali." },
      { max: 9, label: "Ringan", note: "Ada kecemasan ringan. Coba teknik napas 4-7-8 saat mulai tegang." },
      { max: 14, label: "Sedang", note: "Kecemasanmu cukup mengganggu. Bercerita ke konselor bisa membantu." },
      { max: 21, label: "Berat", note: "Kami sarankan kamu menjadwalkan sesi dengan psikolog." },
    ],
    riskItem: -1,
  },
} as const;

export type InstrumentCode = keyof typeof INSTRUMENTS;

export function scoreLevel(code: InstrumentCode, score: number) {
  return INSTRUMENTS[code].levels.find((l) => score <= l.max)!;
}
