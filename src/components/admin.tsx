export const STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "DISCOVERY", "PROPOSAL_SENT", "NEGOTIATION", "WON", "LOST", "NURTURE"] as const;
export const statusLabel = (s: string) => s.replace("_", " ");

const prio: Record<string, string> = { high: "bg-ochre text-paper", qualified: "bg-ink text-paper", potential: "bg-sand text-ink", low: "bg-paper-deep text-muted" };
export const prioLabel: Record<string, string> = { high: "High priority", qualified: "Qualified", potential: "Potential", low: "Low priority" };

export function PriorityBadge({ p }: { p: string }) {
  return <span className={`inline-block px-2 py-0.5 text-xs ${prio[p] || prio.low}`}>{prioLabel[p] || p}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="border border-line bg-white p-5">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="display text-4xl mt-2">{value}</p>
      {hint && <p className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return <h1 className="display text-4xl mb-8">{children}</h1>;
}

export function Bars({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  if (!entries.length) return <p className="text-sm text-muted">No data yet.</p>;
  return (
    <ul className="space-y-2">
      {entries.map(([k, v]) => (
        <li key={k} className="text-sm">
          <div className="flex justify-between"><span>{k}</span><span className="text-muted">{v}</span></div>
          <div className="h-1.5 bg-paper-deep mt-1"><div className="h-1.5 bg-ochre" style={{ width: `${(v / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export const fmtDate = (s?: string | null) => (s ? new Date(s).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC" : "—");
