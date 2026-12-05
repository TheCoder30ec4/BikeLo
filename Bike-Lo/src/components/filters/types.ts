export type RangeValue = [number, number];
/** search: string. range: bounds pair or null when untouched. chips: selected option values. */
export type FilterValue = string | RangeValue | null | string[];
export type FilterValues = Record<string, FilterValue>;

interface GroupBase {
  id: string;
  label: string;
}
export interface SearchGroup extends GroupBase {
  type: "search";
  placeholder?: string;
}
export interface RangeGroup extends GroupBase {
  type: "range";
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  /** Quick picks; value is the range they set. */
  presets?: { label: string; value: RangeValue }[];
}
export interface ChipsGroup extends GroupBase {
  type: "chips";
  options: { value: string; label: string }[];
  /** Default true. When false, picking a chip replaces the selection. */
  multi?: boolean;
}
export type FilterGroup = SearchGroup | RangeGroup | ChipsGroup;

export interface ActiveChip {
  key: string;
  groupId: string;
  label: string;
  /** Set for chips groups: removing the chip drops only this option. */
  value?: string;
}

export function emptyValue(g: FilterGroup): FilterValue {
  return g.type === "search" ? "" : g.type === "range" ? null : [];
}

export function describeRange(g: RangeGroup, [lo, hi]: RangeValue): string {
  if (lo <= g.min) return `Up to ${g.format(hi)}`;
  if (hi >= g.max) return `${g.format(lo)}+`;
  return `${g.format(lo)} to ${g.format(hi)}`;
}

/** A range equal to the full bounds is not a filter. */
export function isRangeActive(g: RangeGroup, v: FilterValue): v is RangeValue {
  return Array.isArray(v) && typeof v[0] === "number" && (v[0] > g.min || (v[1] as number) < g.max);
}

export function activeChips(groups: FilterGroup[], values: FilterValues): ActiveChip[] {
  return groups.flatMap((g): ActiveChip[] => {
    const v = values[g.id];
    if (g.type === "search") {
      return typeof v === "string" && v.trim() ? [{ key: g.id, groupId: g.id, label: `"${v.trim()}"` }] : [];
    }
    if (g.type === "range") {
      return isRangeActive(g, v) ? [{ key: g.id, groupId: g.id, label: describeRange(g, v) }] : [];
    }
    const picked = Array.isArray(v) ? (v as string[]) : [];
    return picked.flatMap((p) => {
      const opt = g.options.find((o) => o.value === p);
      return opt ? [{ key: `${g.id}:${p}`, groupId: g.id, label: opt.label, value: p }] : [];
    });
  });
}

/** Values after removing one active chip. */
export function removeChip(groups: FilterGroup[], values: FilterValues, chip: ActiveChip): FilterValues {
  const g = groups.find((x) => x.id === chip.groupId);
  if (!g) return values;
  const cur = values[g.id];
  if (chip.value !== undefined && Array.isArray(cur)) {
    return { ...values, [g.id]: (cur as string[]).filter((x) => x !== chip.value) };
  }
  return { ...values, [g.id]: emptyValue(g) };
}

export function clearAll(groups: FilterGroup[]): FilterValues {
  return Object.fromEntries(groups.map((g) => [g.id, emptyValue(g)]));
}
