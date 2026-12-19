"use client";

import Script from "next/script";

/** Renders Cloudflare Turnstile only when a site key is configured. */
export function Turnstile() {
  const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!key) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      <div className="cf-turnstile mt-6" data-sitekey={key} data-theme="light" />
    </>
  );
}

export function turnstileToken(form: HTMLFormElement | null): string | undefined {
  const el = form?.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
  return el?.value || undefined;
}
