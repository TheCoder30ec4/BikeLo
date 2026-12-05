export interface Spec {
  label: string;
  value: string;
}

export function SpecGrid({ specs }: { specs: Spec[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      {specs.map((s) => (
        <div key={s.label} className="rounded-xl border border-line bg-surface-2 px-4 py-3">
          <dt className="text-sm text-ink-muted">{s.label}</dt>
          <dd className="text-base font-semibold text-brand-ink">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}
