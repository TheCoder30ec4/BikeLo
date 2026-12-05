import { useMemo } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import FilterPanel from "@/components/filters/FilterPanel";
import type { FilterValue, FilterValues } from "@/components/filters/types";
import { bikeFilterGroups } from "@/components/filters/bikeGroups";
import type { CatalogFilters, CatalogOptions } from "@/lib/catalog";

interface FilterSidebarProps {
  options: CatalogOptions;
  values: CatalogFilters;
  onChange: (groupId: string, value: FilterValue) => void;
  onReset: () => void;
  activeCount: number;
  resultCount: number;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";

export default function FilterSidebar({ options, values, onChange, onReset, activeCount, resultCount }: FilterSidebarProps) {
  const groups = useMemo(() => bikeFilterGroups(options), [options]);
  const panelValues = values as unknown as FilterValues;
  const bikesLabel = `${resultCount} ${resultCount === 1 ? "bike" : "bikes"}`;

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
        <FilterPanel groups={groups} values={panelValues} onChange={onChange} idPrefix="desktop" />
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
              <SheetDescription className="sr-only">Narrow the bike list. Changes apply as you pick.</SheetDescription>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <FilterPanel groups={groups} values={panelValues} onChange={onChange} idPrefix="mobile" />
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
                <button
                  type="button"
                  className={`h-12 flex-1 cursor-pointer rounded-lg bg-brand-red text-base font-bold text-white hover:bg-brand-red-deep ${focusRing}`}
                >
                  Show {bikesLabel}
                </button>
              </SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
