import { Arrow } from "./CtaLink";
import Link from "next/link";

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-[1320px] px-5 sm:px-6 lg:px-10 ${className}`}>{children}</div>;
}

/** Decorative orbit lines used behind page heroes. */
export function Orbits({ className = "", dot = true }: { className?: string; dot?: boolean }) {
  return (
    <svg aria-hidden="true" className={`pointer-events-none ${className}`} viewBox="0 0 600 600" fill="none">
      <g className="orb" stroke="#EDE6DA" strokeOpacity="0.16">
        <ellipse cx="300" cy="300" rx="280" ry="78" />
        <ellipse cx="300" cy="300" rx="270" ry="140" transform="rotate(30 300 300)" />
        <ellipse cx="300" cy="300" rx="250" ry="110" transform="rotate(-40 300 300)" />
      </g>
      {dot && <circle cx="300" cy="300" r="6" fill="#E09A4C" />}
    </svg>
  );
}

export function PageHero({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <Orbits className="absolute -end-48 -top-40 h-[560px] w-[560px] opacity-80 hidden sm:block" />
      <Container className="relative pt-20 pb-16 md:pt-28 md:pb-24">
        {eyebrow && <p className="eyebrow rise flex items-center gap-2"><span className="inline-block h-1.5 w-1.5 rounded-full bg-ochre" aria-hidden="true" />{eyebrow}</p>}
        <h1 className="display mt-6 max-w-5xl text-[2.4rem] sm:text-6xl lg:text-[4.75rem] rise rise-2">{title}</h1>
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
    <Link href={href} className="group block border-t border-line pt-6 pb-8 transition-colors hover:border-ochre">
      {meta && <p className="mono text-muted mb-3">{meta}</p>}
      <h3 className="display text-2xl md:text-[2rem] group-hover:text-ochre transition-colors">{title}</h3>
      {text && <p className="mt-3 text-ink-soft leading-relaxed">{text}</p>}
      <span className="mt-5 inline-flex text-ochre">
        <Arrow />
      </span>
    </Link>
  );
}
