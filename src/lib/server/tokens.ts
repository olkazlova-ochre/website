import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

function key() {
  const k = process.env.SESSION_SECRET || process.env.SERVER_RPC_SECRET;
  if (!k) throw new Error("SESSION_SECRET is not configured");
  return k;
}

export function sign(value: string): string {
  return createHmac("sha256", key()).update(value).digest("base64url");
}

export function verify(value: string, sig: string | undefined | null): boolean {
  if (!sig) return false;
  try {
    const a = Buffer.from(sign(value));
    const b = Buffer.from(sig);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Access token for a lead-magnet resource link sent by email. */
export const resourceToken = (slug: string) => sign(`resource:${slug}`).slice(0, 22);
export const verifyResourceToken = (slug: string, token: string | undefined) => !!token && token === resourceToken(slug);
