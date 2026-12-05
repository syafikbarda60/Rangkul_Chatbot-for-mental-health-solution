// Two safety pieces around curhat: the pause after a self-harm message, and links to the nearest help.

/** After a message reads as self-harm, the chatbot pauses this long and points to people who can help. */
export const LOCK_MS = 30 * 60e3;

export function lockedUntil(s: { chatLockUntil: string | null }, now = new Date()): Date | null {
  return s.chatLockUntil && +new Date(s.chatLockUntil) > +now ? new Date(s.chatLockUntil) : null;
}

export const NEARBY = [
  { label: "Psikolog", q: "psikolog" },
  { label: "Puskesmas", q: "puskesmas" },
  { label: "Rumah sakit jiwa", q: "rumah sakit jiwa" },
  { label: "Konseling kampus", q: "layanan konseling mahasiswa" },
] as const;

/** A Google Maps search for help near the student. Coordinates go only into the link they open. */
export function mapsUrl(q: string, at?: { lat: number; lng: number }): string {
  const base = `https://www.google.com/maps/search/${encodeURIComponent(q)}`;
  return at ? `${base}/@${at.lat.toFixed(4)},${at.lng.toFixed(4)},14z` : `${base}+terdekat`;
}
