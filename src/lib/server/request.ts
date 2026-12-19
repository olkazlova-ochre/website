import "server-only";
import { createHash } from "node:crypto";

export function ipHash(req: Request): string {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  // Salted hash: we rate-limit by it but never store the raw address.
  return createHash("sha256").update(`${process.env.SERVER_RPC_SECRET || "ochre"}:${ip}`).digest("hex").slice(0, 32);
}

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(req.url).host || new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
