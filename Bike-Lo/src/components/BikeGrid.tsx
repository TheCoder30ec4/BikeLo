import BikeCard from "./BikeCard";
import ActiveFilters from "@/components/filters/ActiveFilters";
import type { ActiveChip } from "@/components/filters/types";
import { SORT_OPTIONS, type CatalogBike, type SortKey } from "@/lib/catalog";

interface BikeGridProps {
  /** Already filtered and sorted. */
  bikes: CatalogBike[];
  /** Bikes loaded before filtering; 0 means the catalog itself is empty. */
  loadedCount: number;
  sort: SortKey;
  onSortChange: (sort: SortKey) => void;
  chips: ActiveChip[];
  onRemoveChip: (chip: ActiveChip) => void;
  onClearAll: () => void;
  wishlistedBikes: Set<string>;
  onWishlistToggle: (bikeId: string) => void;
  /** Heading level: the Buy page owns the h1; Bikes already has its own. */
  headingAs?: "h1" | "h2";
}

export default function BikeGrid({
  bikes: sortedBikes,
  loadedCount,
  sort,
  onSortChange,
  chips,
  onRemoveChip,
  onClearAll,
  wishlistedBikes,
  onWishlistToggle,
  headingAs = "h1",
}: BikeGridProps) {
  const Heading = headingAs;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <Heading className="text-5xl leading-none text-brand-ink sm:text-6xl">Catalog</Heading>
          <p className="mt-2 text-sm text-ink-muted" aria-live="polite" data-testid="result-count">
            {sortedBikes.length === 0
              ? "No bikes found"
              : `${sortedBikes.length} inspected bike${sortedBikes.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        {loadedCount > 0 && (
          <div className="flex items-center gap-3">
            <label htmlFor="sort-bikes" className="text-sm font-semibold text-ink-muted">
              Sort by
            </label>
            <select
              id="sort-bikes"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortKey)}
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

      <ActiveFilters chips={chips} onRemove={onRemoveChip} onClearAll={onClearAll} />

      {sortedBikes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <h3 className="mb-1 text-3xl text-brand-ink">{loadedCount === 0 ? "No bikes listed yet" : "No bikes match"}</h3>
          <p className="max-w-sm text-sm text-ink-muted">
            {loadedCount === 0
              ? "Check back soon, new bikes are added after inspection."
              : "Nothing fits these filters. Remove one above or clear all to see more bikes."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {sortedBikes.map((bike) => (
            <BikeCard
              key={bike.id}
              bike={bike}
              isWishlisted={wishlistedBikes.has(bike.id)}
              onWishlistToggle={onWishlistToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}
