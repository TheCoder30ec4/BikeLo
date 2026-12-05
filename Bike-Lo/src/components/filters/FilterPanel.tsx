import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import RangeSlider from "./RangeSlider";
import {
  emptyValue,
  isRangeActive,
  type ChipsGroup,
  type FilterGroup,
  type FilterValue,
  type FilterValues,
  type RangeGroup,
  type RangeValue,
  type SearchGroup,
} from "./types";

export interface FilterPanelProps {
  groups: FilterGroup[];
  values: FilterValues;
  onChange: (groupId: string, value: FilterValue) => void;
  /** Unique per mounted copy of the panel, so ids stay unique. */
  idPrefix: string;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";
const chipBase = `min-h-9 cursor-pointer rounded-lg border px-3 text-sm font-semibold transition-colors motion-reduce:transition-none ${focusRing}`;
const chipOn = "border-brand-red bg-brand-red text-white";
const chipOff = "border-line bg-white text-brand-ink hover:border-brand-red hover:text-brand-red";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`${chipBase} ${on ? chipOn : chipOff}`}>
      {children}
    </button>
  );
}

function SearchBody({ g, value, onChange, id }: { g: SearchGroup; value: string; onChange: (v: string) => void; id: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
      <input
        id={id}
        type="search"
        aria-label={g.label}
        placeholder={g.placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-11 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-brand-ink placeholder:text-ink-muted ${focusRing}`}
      />
    </div>
  );
}

function RangeBody({ g, value, onChange, id }: { g: RangeGroup; value: FilterValue; onChange: (v: RangeValue | null) => void; id: string }) {
  if (g.max <= g.min) return <p className="text-sm text-ink-muted">Nothing to narrow yet.</p>;
  const current: RangeValue = isRangeActive(g, value) ? value : [g.min, g.max];
  const sameAs = (p: RangeValue) => isRangeActive(g, value) && value[0] === p[0] && value[1] === p[1];
  return (
    <div className="space-y-3">
      {g.presets && (
        <div className="flex flex-wrap gap-2">
          {g.presets.map((p) => (
            <Chip key={p.label} on={sameAs(p.value)} onClick={() => onChange(sameAs(p.value) ? null : p.value)}>
              {p.label}
            </Chip>
          ))}
        </div>
      )}
      <RangeSlider
        idPrefix={id}
        label={g.label}
        min={g.min}
        max={g.max}
        step={g.step}
        value={current}
        format={g.format}
        onChange={(v) => onChange(v[0] <= g.min && v[1] >= g.max ? null : v)}
      />
      <p className="text-sm tabular-nums text-ink-muted" aria-live="polite">
        {g.format(current[0])} to {g.format(current[1])}
      </p>
    </div>
  );
}

function ChipsBody({ g, value, onChange }: { g: ChipsGroup; value: string[]; onChange: (v: string[]) => void }) {
  const multi = g.multi !== false;
  const toggle = (v: string) => {
    if (value.includes(v)) return onChange(value.filter((x) => x !== v));
    onChange(multi ? [...value, v] : [v]);
  };
  if (g.options.length === 0) return <p className="text-sm text-ink-muted">Nothing to pick yet.</p>;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={g.label}>
      {g.options.map((o) => (
        <Chip key={o.value} on={value.includes(o.value)} onClick={() => toggle(o.value)}>
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

function isGroupActive(g: FilterGroup, v: FilterValue): boolean {
  if (g.type === "search") return typeof v === "string" && v.trim() !== "";
  if (g.type === "range") return isRangeActive(g, v);
  return Array.isArray(v) && v.length > 0;
}

function Group({ g, value, onChange, idPrefix }: { g: FilterGroup; value: FilterValue; onChange: FilterPanelProps["onChange"]; idPrefix: string }) {
  const [open, setOpen] = useState(true);
  const bodyId = `${idPrefix}-${g.id}`;
  const set = (v: FilterValue) => onChange(g.id, v);
  return (
    <section className="border-b border-line py-4 first:pt-0 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
          className={`-mx-1 flex min-h-9 flex-1 cursor-pointer items-center justify-between rounded-md px-1 text-left text-base font-bold text-brand-ink ${focusRing}`}
        >
          {g.label}
          <ChevronDown className={`size-4 text-ink-muted transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {isGroupActive(g, value) && (
          <button
            type="button"
            onClick={() => set(emptyValue(g))}
            className={`min-h-9 cursor-pointer rounded-md px-2 text-sm font-semibold text-brand-red underline-offset-2 hover:underline ${focusRing}`}
          >
            Clear<span className="sr-only"> {g.label}</span>
          </button>
        )}
      </div>
      <div id={bodyId} hidden={!open} className="pt-3">
        {g.type === "search" && <SearchBody g={g} id={`${bodyId}-input`} value={typeof value === "string" ? value : ""} onChange={set} />}
        {g.type === "range" && <RangeBody g={g} id={bodyId} value={value} onChange={set} />}
        {g.type === "chips" && <ChipsBody g={g} value={Array.isArray(value) ? (value as string[]) : []} onChange={set} />}
      </div>
    </section>
  );
}

/** Config-driven filter groups. Owns no filter state; the caller holds `values`. */
export default function FilterPanel({ groups, values, onChange, idPrefix }: FilterPanelProps) {
  return (
    <div>
      {groups.map((g) => (
        <Group key={g.id} g={g} value={values[g.id] ?? emptyValue(g)} onChange={onChange} idPrefix={idPrefix} />
      ))}
    </div>
  );
}
