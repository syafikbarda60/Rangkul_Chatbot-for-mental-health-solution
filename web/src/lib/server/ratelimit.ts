// In-memory fixed-window limiter — enough for single-instance Hostinger Node.
// PRD 5.6: ~30 chat/h per user, 5 login attempts/10m per IP.
const hits = new Map<string, number[]>();

export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > max;
}

export const chatLimited = (userId: string) => limited(`chat:${userId}`, 30, 3600e3);
export const loginLimited = (ip: string) => limited(`login:${ip}`, 5, 600e3);
export const registerLimited = (ip: string) => limited(`daftar:${ip}`, 10, 3600e3);
