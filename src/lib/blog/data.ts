import "server-only";
import type { Locale } from "@/lib/i18n";

export type PostMeta = {
  id: string;
  group_id: string;
  lang: Locale;
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  pillar: string;
  tags: string[];
  keywords: string[];
  reading_minutes: number;
  source: "studio" | "bot";
  published_at: string;
  updated_at: string;
};
export type Post = PostMeta & { body: string; alternates: Partial<Record<Locale, string>>; related: PostMeta[] };
export type PostIndexEntry = { group_id: string; lang: Locale; slug: string; published_at: string; updated_at: string };

/** Blog posts change at most a few times a day, so pages are cached and refreshed every 10 minutes. */
export const BLOG_REVALIDATE = 600;

async function call<T>(fn: string, args: Record<string, unknown>, fallback: T): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SERVER_RPC_SECRET;
  if (!url || !key || !secret) return fallback;
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_secret: secret, ...args }),
      next: { revalidate: BLOG_REVALIDATE, tags: ["blog"] },
    });
    if (!res.ok) {
      console.error("blog rpc failed", fn, res.status);
      return fallback;
    }
    const data = await res.json();
    return (data ?? fallback) as T;
  } catch (e) {
    console.error("blog rpc error", fn, e);
    return fallback;
  }
}

export function listPosts(lang: Locale, limit = 48, offset = 0): Promise<PostMeta[]> {
  return call<PostMeta[]>("blog_list", { p_lang: lang, p_limit: limit, p_offset: offset }, []);
}

export function getPost(lang: Locale, slug: string): Promise<Post | null> {
  if (!/^[a-z0-9-]{3,90}$/.test(slug)) return Promise.resolve(null);
  return call<Post | null>("blog_get", { p_lang: lang, p_slug: slug }, null);
}

export function postIndex(): Promise<PostIndexEntry[]> {
  return call<PostIndexEntry[]>("blog_index", {}, []);
}
