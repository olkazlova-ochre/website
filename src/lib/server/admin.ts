import "server-only";
import { rpc } from "./db";
import { requireAdmin } from "./session";

/** Database call for admin pages: verifies the admin session on every call, not only in the layout. */
export async function adminRpc<T = unknown>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  await requireAdmin();
  return rpc<T>(fn, args);
}
