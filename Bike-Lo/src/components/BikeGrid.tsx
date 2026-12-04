import { useState, useMemo } from "react";
import BikeCard from "./BikeCard";
import type { Bike } from "@/types/bike";

interface BikeGridProps {
  bikes: Bike[];
  wishlistedBikes: Set<string>;
  onWishlistToggle: (bikeId: string) => void;
  /** Heading level: the Buy page owns the h1; Bikes already has its own. */
  headingAs?: "h1" | "h2";
}

type SortOption = "newest" | "price-asc" | "price-desc";

export default function BikeGrid({ bikes, wishlistedBikes, onWishlistToggle, headingAs = "h1" }: BikeGridProps) {
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const Heading = headingAs;

  const sortedBikes = useMemo(() => {
    const copy = [...bikes];
    if (sortBy === "price-asc") return copy.sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") return copy.sort((a, b) => b.price - a.price);
    return copy.sort((a, b) => b.year - a.year); // newest first
  }, [bikes, sortBy]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <Heading className="text-5xl leading-none text-brand-ink sm:text-6xl">Catalog</Heading>
          <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
            {bikes.length > 0
              ? `Showing ${sortedBikes.length} inspected bike${sortedBikes.length !== 1 ? "s" : ""}`
              : "No bikes found"}
          </p>
        </div>
        {bikes.length > 0 && (
          <div className="flex items-center gap-3">
            <label htmlFor="sort-bikes" className="text-sm font-semibold text-ink-muted">
              Sort by
            </label>
            <select
              id="sort-bikes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-11 cursor-pointer rounded-lg border border-line bg-white px-3 text-sm font-bold text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            >
              <option value="newest">Newest first</option>
              <option value="price-desc">Price: high to low</option>
              <option value="price-asc">Price: low to high</option>
            </select>
          </div>
        )}
      </div>

      {sortedBikes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <h3 className="mb-1 text-3xl text-brand-ink">No bikes match</h3>
          <p className="max-w-sm text-sm text-ink-muted">
            Nothing fits these filters. Widen the price range or clear the brand filters to see more bikes.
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
