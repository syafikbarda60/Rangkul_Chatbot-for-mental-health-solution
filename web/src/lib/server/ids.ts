import { Prisma } from "@prisma/client";

// The browser names new rows itself (crypto.randomUUID), so it can show them at once and a retried POST
// lands on the same row instead of a copy.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const clientId = (id: unknown) => (typeof id === "string" && UUID.test(id) ? id : undefined);

export const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
