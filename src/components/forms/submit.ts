"use client";

import { useEffect, useRef } from "react";
import { getAttribution } from "@/lib/analytics";

export type SubmitResult = { ok: true; emailSent?: boolean; score?: number } | { ok: false; error: "invalid" | "rate_limited" | "unavailable" | "spam" | "generic" };

export async function submitLead(payload: Record<string, unknown>): Promise<SubmitResult> {
  const attr = getAttribution();
  try {
    const res = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...attr, ...payload, page: location.pathname }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: (data.error as SubmitResult extends { error: infer E } ? E : never) || "generic" };
    return { ok: true, emailSent: data.emailSent, score: data.score };
  } catch {
    return { ok: false, error: "generic" };
  }
}

export const inputCls =
  "w-full bg-transparent border-b border-ink/30 py-3 text-lg outline-none transition-colors focus:border-ochre placeholder:text-muted/60 aria-[invalid=true]:border-red-700";
export const labelCls = "block text-sm text-ink-soft mb-1";

/** Time the form was first shown, used for a minimum-fill-time spam check. */
export function useMountedAt() {
  const ref = useRef(0);
  useEffect(() => {
    ref.current = Date.now();
  }, []);
  return ref;
}
