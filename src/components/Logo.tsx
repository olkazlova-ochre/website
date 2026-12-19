export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} dir="ltr">
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="11" cy="11" r="5.5" fill="var(--color-ochre)" />
      </svg>
      <span className="font-[family-name:var(--font-display-latin)] text-[1.45rem] tracking-[0.22em] leading-none">OCHRE</span>
    </span>
  );
}
