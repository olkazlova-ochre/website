"use client";

import Link from "next/link";
import { track } from "@/lib/analytics";

type Props = {
  href: string;
  children: React.ReactNode;
  cta: string;
  location: string;
  variant?: "primary" | "secondary" | "text" | "light";
  className?: string;
  external?: boolean;
};

const styles = {
  primary: "rounded-full bg-ochre text-paper hover:bg-ochre-light px-7 py-4 min-h-11",
  secondary: "rounded-full border border-ink/40 text-ink hover:border-ochre hover:text-ochre px-7 py-4 min-h-11",
  light: "rounded-full bg-paper text-ink hover:bg-oxblood px-7 py-4 min-h-11",
  text: "text-ink underline decoration-ochre decoration-1 underline-offset-[6px] hover:decoration-2 py-2",
};

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={`rtl:-scale-x-100 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 ${className}`} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function CtaLink({ href, children, cta, location, variant = "primary", className = "", external }: Props) {
  const cls = `group inline-flex items-center gap-3 text-[0.95rem] font-medium tracking-wide transition-colors duration-300 ${styles[variant]} ${className}`;
  const onClick = () => track("cta_click", { cta, location });
  if (external)
    return (
      <a href={href} className={cls} onClick={onClick} target="_blank" rel="noopener noreferrer">
        {children}
        <Arrow />
      </a>
    );
  return (
    <Link href={href} className={cls} onClick={onClick}>
      {children}
      <Arrow />
    </Link>
  );
}
