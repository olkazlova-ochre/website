import Link from "next/link";
import type { ReactNode } from "react";

/**
 * A small, safe Markdown renderer for blog posts. It produces React elements only (never raw HTML),
 * so text coming from the database can't inject markup or scripts.
 * Supports: ## / ### headings, paragraphs, - and 1. lists, > quotes, **bold**, *italic*, [links](url).
 */

function safeHref(href: string): string | null {
  const h = href.trim();
  if (h.startsWith("/") && !h.startsWith("//")) return h;
  if (/^https:\/\/[^\s]+$/i.test(h)) return h;
  if (/^mailto:[^\s]+$/i.test(h)) return h;
  return null;
}

function inline(text: string, keyBase: string, p: (s: string) => string = (s) => s): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(p(text.slice(last, m.index)));
    const k = `${keyBase}-${i++}`;
    if (m[1] !== undefined) {
      const href = safeHref(m[2]);
      if (!href) out.push(p(m[1]));
      else if (href.startsWith("/")) out.push(<Link key={k} href={href}>{p(m[1])}</Link>);
      else out.push(<a key={k} href={href} target="_blank" rel="noopener noreferrer">{p(m[1])}</a>);
    } else if (m[3] !== undefined) out.push(<strong key={k}>{p(m[3])}</strong>);
    else if (m[4] !== undefined) out.push(<em key={k}>{p(m[4])}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(p(text.slice(last)));
  return out;
}

export type Heading = { id: string; text: string };

export function slugifyHeading(text: string, i: number): string {
  const base = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60);
  return base ? `${base}` : `section-${i}`;
}

export function headings(md: string): Heading[] {
  return md
    .split(/\n/)
    .filter((l) => /^##\s+/.test(l))
    .map((l, i) => {
      const text = l.replace(/^##\s+/, "").trim();
      return { id: slugifyHeading(text, i), text };
    });
}

export function Markdown({ source, polish }: { source: string; polish?: (s: string) => string }) {
  const p = polish || ((s: string) => s);
  const blocks = source.replace(/\r\n/g, "\n").trim().split(/\n{2,}/);
  let h2 = 0;
  return (
    <>
      {blocks.map((block, bi) => {
        const k = `b${bi}`;
        const lines = block.split("\n");
        if (/^###\s+/.test(block)) return <h3 key={k}>{inline(block.replace(/^###\s+/, ""), k, p)}</h3>;
        if (/^##\s+/.test(block)) {
          const text = block.replace(/^##\s+/, "").trim();
          return <h2 key={k} id={slugifyHeading(text, h2++)}>{inline(text, k, p)}</h2>;
        }
        if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
          return <ul key={k}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*[-*]\s+/, ""), `${k}-${li}`, p)}</li>)}</ul>;
        }
        if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          return <ol key={k}>{lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*\d+[.)]\s+/, ""), `${k}-${li}`, p)}</li>)}</ol>;
        }
        if (lines.every((l) => /^>\s?/.test(l))) {
          return <blockquote key={k}>{inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "), k, p)}</blockquote>;
        }
        return <p key={k}>{inline(lines.join(" "), k, p)}</p>;
      })}
    </>
  );
}
