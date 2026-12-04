// Deterministic crisis check, run before any AI call (PRD 5.1 step 1).
// ponytail: phrase list, not a classifier. Backend owns the real list; extend both together.

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b" };

const collapse = (s: string) => s.replace(/(.)\1+/g, "$1");

const SLANG_RAW: Record<string, string> = {
  pengen: "ingin", pingin: "ingin", pgn: "ingin", mo: "mau",
  ga: "tidak", gak: "tidak", gk: "tidak", nggak: "tidak", ngga: "tidak", enggak: "tidak", tdk: "tidak", g: "tidak",
  gakuat: "tidak kuat", gkuat: "tidak kuat",
  udah: "sudah", udh: "sudah", dah: "sudah", aja: "saja", ajah: "saja",
  idup: "hidup", bundir: "bunuh diri", akhirin: "akhiri", ngakhirin: "akhiri", mengakhirin: "mengakhiri",
  yg: "yang", dgn: "dengan", sm: "sama", bgt: "banget",
};

// Keys go through the same letter-collapse as input ("nggak" arrives as "ngak").
const SLANG: Record<string, string> = Object.fromEntries(
  Object.entries(SLANG_RAW).map(([k, v]) => [collapse(k), v]),
);

/** Lowercase, leetspeak to letters, collapse repeated letters, standardize slang. */
export function normalize(text: string): string {
  const flat = collapse(
    text
      .toLowerCase()
      .replace(/[0134578]/g, (c) => LEET[c] ?? c)
      .replace(/[^a-z\s]/g, " "),
  );
  return flat
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => SLANG[w] ?? w)
    .join(" ");
}

const PHRASES = [
  "bunuh diri", "ingin mati", "mau mati", "lebih baik mati",
  "mengakhiri hidup", "akhiri hidup", "akhiri semuanya", "mengakhiri semuanya",
  "tidak ingin hidup", "tidak mau hidup", "tidak kuat hidup", "capek hidup", "lelah hidup",
  "hidup tidak ada artinya", "tidak ada gunanya hidup",
  "menyakiti diri", "melukai diri", "sayat tangan", "menyayat", "self harm", "selfharm",
  "gantung diri", "lompat dari", "overdosis", "minum racun",
].map(normalize);

export function isCrisis(text: string): boolean {
  const padded = ` ${normalize(text)} `;
  return PHRASES.some((p) => padded.includes(` ${p} `));
}
