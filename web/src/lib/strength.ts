/** How strong a new password looks: length first, then variety. A hint for the user, not a security check. */
const COMMON = /^(password|sandi|katasandi|qwerty|rangkul|admin|1234|abcd)/i;

export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (pw.length < 8) return { score: 0, label: "Terlalu pendek" };
  if (COMMON.test(pw) || /^(.)\1+$/.test(pw)) return { score: 1, label: "Lemah" };
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  const points = variety + (pw.length >= 12 ? 1 : 0);
  return points >= 4 ? { score: 3, label: "Kuat" } : points >= 3 ? { score: 2, label: "Sedang" } : { score: 1, label: "Lemah" };
}
