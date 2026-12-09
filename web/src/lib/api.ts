export class ApiError extends Error {
  constructor(public status: number, public data: { error?: string; lockedUntil?: string }) {
    super(data.error ?? "Layanan belum bisa dihubungi. Coba lagi.");
  }
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}
