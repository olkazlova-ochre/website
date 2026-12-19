import { Arrow } from "./CtaLink";
import Link from "next/link";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1320px] px-6 lg:px-10 ${className}`}>{children}</div>;
}

export function PageHero({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line">
      <Container className="pt-20 pb-16 md:pt-28 md:pb-24">
        {eyebrow && <p className="eyebrow rise">{eyebrow}</p>}
        <h1 className="display mt-5 max-w-5xl text-5xl md:text-7xl lg:text-[5.5rem] rise rise-2">{title}</h1>
        {lead && <p className="mt-8 max-w-2xl text-lg md:text-xl text-ink-soft leading-relaxed rise rise-3">{lead}</p>}
        {children && <div className="mt-10 rise rise-3">{children}</div>}
      </Container>
    </section>
  );
}

export function SectionLabel({ n, children }: { n?: string; children: React.ReactNode }) {
  return (
    <p className="eyebrow flex items-center gap-3">
      {n && <span className="text-muted">{n}</span>}
      <span className="h-px w-8 bg-ochre" aria-hidden="true" />
      {children}
    </p>
  );
}

export function CardLink({ href, title, text, meta }: { href: string; title: string; text?: string; meta?: string }) {
  return (
    <Link href={href} className="group block border-t border-ink/80 pt-6 pb-8 transition-colors hover:border-ochre">
      {meta && <p className="text-xs text-muted tracking-wide mb-3">{meta}</p>}
      <h3 className="display text-3xl md:text-4xl group-hover:text-ochre-deep transition-colors">{title}</h3>
      {text && <p className="mt-3 text-ink-soft leading-relaxed">{text}</p>}
      <span className="mt-5 inline-flex text-ochre-deep">
        <Arrow />
      </span>
    </Link>
  );
}
