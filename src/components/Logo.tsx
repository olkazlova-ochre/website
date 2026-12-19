import { useId } from "react";

/** The planet mark: a small ochre sphere with a tilted orbit. Reused as a motif across the site. */
export function PlanetMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
      <defs>
        <radialGradient id={`pm${id}`} cx="38%" cy="34%" r="70%">
          <stop offset="0" stopColor="#F0B56B" />
          <stop offset="1" stopColor="#9A4A22" />
        </radialGradient>
      </defs>
      <ellipse cx="11" cy="11" rx="10.2" ry="4.6" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(-25 11 11)" />
      <circle cx="11" cy="11" r="6" fill={`url(#pm${id})`} />
    </svg>
  );
}

/** Wordmark: the planet replaces the letter O, followed by CHRE. */
export function Logo({ className = "", size = "md" }: { className?: string; size?: "md" | "xl" }) {
  if (size === "xl")
    return (
      <span className={`inline-flex items-center gap-[0.04em] font-[family-name:var(--font-display-latin)] font-semibold leading-none tracking-[-0.04em] ${className}`} dir="ltr" aria-hidden="true">
        <PlanetMark size={0} className="h-[0.92em] w-[0.92em] shrink-0" />
        <span>CHRE</span>
      </span>
    );
  return (
    <span className={`inline-flex items-center gap-[3px] ${className}`} dir="ltr">
      <PlanetMark size={26} />
      <span aria-hidden="true" className="font-[family-name:var(--font-display-latin)] font-semibold text-[1.2rem] tracking-[0.12em] leading-none">CHRE</span>
    </span>
  );
}
