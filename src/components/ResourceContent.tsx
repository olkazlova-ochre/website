export type ResourceSection = { title: string; items: string[] };

export function ResourceContent({ sections }: { sections: ResourceSection[] }) {
  return (
    <div className="space-y-10">
      {sections.map((s, i) => (
        <section key={s.title}>
          <h3 className="display text-3xl"><span className="text-ochre me-3">{String(i + 1).padStart(2, "0")}</span>{s.title}</h3>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {s.items.map((it) => (
              <li key={it} className="flex gap-4 py-3">
                <span className="mt-1 h-4 w-4 shrink-0 border border-ink/50" aria-hidden="true" />
                <span>{it}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
