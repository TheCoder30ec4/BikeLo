import { useEffect, useMemo, useState } from "react";
import { formatRupees } from "@/lib/price";
import { Link } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import FilterPanel from "@/components/filters/FilterPanel";
import ActiveFilters from "@/components/filters/ActiveFilters";
import {
  activeChips,
  clearAll,
  isRangeActive,
  removeChip,
  type ActiveChip,
  type FilterGroup,
  type FilterValue,
  type FilterValues,
  type RangeValue,
} from "@/components/filters/types";
import { bikeImageUrl } from "@/services/bikeService";
import { getParts } from "@/services/partService";
import type { SparePartResponse } from "@/types/api";

type SortKey = "newest" | "price-asc" | "price-desc" | "name";
const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
];

const STEP = 50;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";
const unique = (xs: (string | null)[]) => [...new Set(xs.map((x) => x?.trim()).filter((x): x is string => !!x))].sort();

/** Filter config for the parts catalog; brand and condition chips come from the data. */
function partGroups(parts: SparePartResponse[]): FilterGroup[] {
  const prices = parts.map((p) => Number(p.price));
  const min = prices.length ? Math.floor(Math.min(...prices) / STEP) * STEP : 0;
  const max = Math.max(prices.length ? Math.ceil(Math.max(...prices) / STEP) * STEP : STEP, min + STEP);
  const r = (a: number, b: number): RangeValue => [Math.min(Math.max(a, min), max), Math.min(Math.max(b, min), max)];
  return [
    { id: "query", type: "search", label: "Search", placeholder: "Part, brand or bike model" },
    {
      id: "price",
      type: "range",
      label: "Price",
      min,
      max,
      step: STEP,
      format: rupees,
      presets: [
        { label: "Under ₹500", value: r(min, 500) },
        { label: "₹500–2,000", value: r(500, 2000) },
        { label: "₹2,000–5,000", value: r(2000, 5000) },
        { label: "₹5,000+", value: r(5000, max) },
      ],
    },
    { id: "brands", type: "chips", label: "Brand", options: unique(parts.map((p) => p.brand)).map((b) => ({ value: b, label: b })) },
    { id: "condition", type: "chips", label: "Condition", options: unique(parts.map((p) => p.condition)).map((c) => ({ value: c, label: c })) },
    {
      id: "availability",
      type: "chips",
      label: "Availability",
      multi: false,
      options: [{ value: "in", label: "In stock" }],
    },
  ];
}

function filterParts(parts: SparePartResponse[], groups: FilterGroup[], v: FilterValues): SparePartResponse[] {
  const q = typeof v.query === "string" ? v.query.trim().toLowerCase() : "";
  const priceG = groups.find((g) => g.id === "price");
  const range = priceG?.type === "range" && isRangeActive(priceG, v.price) ? v.price : null;
  const list = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
  const brands = list("brands");
  const conds = list("condition");
  const inStock = list("availability").includes("in");
  return parts.filter((p) => {
    if (q && ![p.name, p.brand, p.compatible_models].some((s) => s?.toLowerCase().includes(q))) return false;
    if (range && priceG?.type === "range") {
      if (range[0] > priceG.min && p.price < range[0]) return false;
      if (range[1] < priceG.max && p.price > range[1]) return false;
    }
    if (brands.length && !(p.brand && brands.includes(p.brand.trim()))) return false;
    if (conds.length && !(p.condition && conds.includes(p.condition.trim()))) return false;
    if (inStock && !p.is_available) return false;
    return true;
  });
}

function sortParts(parts: SparePartResponse[], sort: SortKey) {
  const t = (p: SparePartResponse) => Date.parse(p.created_at) || 0;
  return [...parts].sort((a, b) =>
    sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : sort === "name" ? a.name.localeCompare(b.name) : t(b) - t(a),
  );
}

function PartCard({ part }: { part: SparePartResponse }) {
  const img = bikeImageUrl(part.images?.[0]?.url);
  return (
    <article className="group relative overflow-hidden rounded-xl border border-line bg-white transition-[border-color,box-shadow] duration-300 hover:border-brand-red/50 hover:shadow-lg focus-within:ring-2 focus-within:ring-brand-red motion-reduce:transition-none">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        {img ? (
          <img
            src={img}
            alt={part.name}
            width={640}
            height={480}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-ink-muted">No photo yet</div>
        )}
        {!part.is_available && (
          <span className="absolute left-3 top-3 rounded-md bg-brand-ink px-2 py-0.5 text-xs font-bold text-white">Out of stock</span>
        )}
        <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-3 py-1.5 shadow-sm">
          <span className="text-lg font-bold text-brand-ink" style={{ fontFamily: "var(--font-display)" }}>
            {formatRupees(Number(part.price))}
          </span>
        </div>
      </div>
      <div className="space-y-3 p-5">
        <div className="space-y-0.5">
          <h3 className="text-2xl leading-tight text-brand-ink group-hover:text-brand-red">
            <Link to={`/parts/${encodeURIComponent(part.id)}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {part.name}
            </Link>
          </h3>
          <p className="truncate text-sm text-ink-muted">{[part.brand, part.condition].filter(Boolean).join(", ")}</p>
        </div>
        {part.compatible_models && <p className="line-clamp-2 text-sm text-ink-muted">Fits {part.compatible_models}</p>}
        <div className="flex justify-end border-t border-line pt-3">
          <span className="rounded border border-line px-3 py-1.5 text-sm font-bold text-brand-ink transition-colors group-hover:border-brand-red group-hover:text-brand-red">
            View details
          </span>
        </div>
      </div>
    </article>
  );
}

interface FilterNavProps {
  groups: FilterGroup[];
  values: FilterValues;
  onChange: (id: string, v: FilterValue) => void;
  onReset: () => void;
  activeCount: number;
  resultCount: number;
}

/** Same shell as the bike FilterSidebar: aside on desktop, bottom sheet on mobile. */
function PartFilters({ groups, values, onChange, onReset, activeCount, resultCount }: FilterNavProps) {
  return (
    <>
      <aside
        aria-label="Filters"
        className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-72 flex-shrink-0 flex-col overflow-y-auto rounded-xl border border-line bg-white p-5 lg:flex xl:w-80"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-3xl text-brand-ink">Filters</h2>
          {activeCount > 0 && (
            <button type="button" onClick={onReset} className={`min-h-9 cursor-pointer rounded-md px-2 text-sm font-bold text-brand-red underline underline-offset-2 ${focusRing}`}>
              Reset
            </button>
          )}
        </div>
        <FilterPanel groups={groups} values={values} onChange={onChange} idPrefix="desktop" />
      </aside>

      <div className="block w-full lg:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-white text-lg font-bold text-brand-ink hover:border-brand-red ${focusRing}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              <SlidersHorizontal className="size-4 text-brand-red" aria-hidden="true" />
              Filters{activeCount > 0 ? ` (${activeCount})` : ""}
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[88dvh] gap-0 rounded-t-2xl border-t border-line bg-white p-0">
            <div className="border-b border-line px-5 py-4 pr-14">
              <SheetTitle className="text-3xl text-brand-ink">Filters</SheetTitle>
              <SheetDescription className="sr-only">Narrow the parts list. Changes apply as you pick.</SheetDescription>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <FilterPanel groups={groups} values={values} onChange={onChange} idPrefix="mobile" />
            </div>
            <div className="sticky bottom-0 flex gap-3 border-t border-line bg-white px-5 py-3">
              <button
                type="button"
                onClick={onReset}
                disabled={activeCount === 0}
                className={`h-12 cursor-pointer rounded-lg border border-line px-5 text-base font-bold text-brand-ink hover:border-brand-red disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
              >
                Reset
              </button>
              <SheetClose asChild>
                <button type="button" className={`h-12 flex-1 cursor-pointer rounded-lg bg-brand-red text-base font-bold text-white hover:bg-brand-red-deep ${focusRing}`}>
                  Show {resultCount} {resultCount === 1 ? "part" : "parts"}
                </button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

export default function Parts() {
  const [parts, setParts] = useState<SparePartResponse[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [values, setValues] = useState<FilterValues>({});
  const [sort, setSort] = useState<SortKey>("newest");

  useEffect(() => {
    const ctrl = new AbortController();
    getParts(ctrl.signal)
      .then((data) => setParts(Array.isArray(data) ? data : []))
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        toast.error(err instanceof Error ? err.message : "Could not load spare parts.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoaded(true);
      });
    return () => ctrl.abort();
  }, []);

  const groups = useMemo(() => partGroups(parts), [parts]);
  const chips = useMemo(() => activeChips(groups, values), [groups, values]);
  const shown = useMemo(() => sortParts(filterParts(parts, groups, values), sort), [parts, groups, values, sort]);
  const reset = () => setValues(clearAll(groups));

  return (
    <div className="min-h-screen pt-16">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-10">
        <PartFilters
          groups={groups}
          values={values}
          onChange={(id, v) => setValues((cur) => ({ ...cur, [id]: v }))}
          onReset={reset}
          activeCount={chips.length}
          resultCount={shown.length}
        />
        <div className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <h1 className="text-5xl leading-none text-brand-ink sm:text-6xl">Spare parts</h1>
              <p className="mt-2 text-sm text-ink-muted" aria-live="polite" data-testid="result-count">
                {!loaded ? "Loading parts" : shown.length === 0 ? "No parts found" : `${shown.length} part${shown.length !== 1 ? "s" : ""}`}
              </p>
            </div>
            {parts.length > 0 && (
              <div className="flex items-center gap-3">
                <label htmlFor="sort-parts" className="text-sm font-semibold text-ink-muted">
                  Sort by
                </label>
                <select
                  id="sort-parts"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  className="h-11 cursor-pointer rounded-lg border border-line bg-white px-3 text-sm font-bold text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <ActiveFilters
            chips={chips}
            onRemove={(c: ActiveChip) => setValues(removeChip(groups, values, c))}
            onClearAll={reset}
          />

          {shown.length === 0 ? (
            loaded && (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <h2 className="mb-1 text-3xl text-brand-ink">{parts.length === 0 ? "No spare parts listed yet" : "No parts match"}</h2>
                <p className="max-w-sm text-sm text-ink-muted">
                  {parts.length === 0
                    ? "Check back soon, new parts are added regularly."
                    : "Nothing fits these filters. Remove one above or clear all to see more parts."}
                </p>
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((p) => (
                <PartCard key={p.id} part={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
