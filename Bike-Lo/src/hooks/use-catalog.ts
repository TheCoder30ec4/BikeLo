import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getBikes, mapBikeResponseToBike } from "@/services/bikeService";
import {
  EMPTY_FILTERS,
  catalogOptions,
  filterBikes,
  sortBikes,
  type CatalogBike,
  type CatalogFilters,
  type SortKey,
} from "@/lib/catalog";
import { activeChips, clearAll, removeChip, type ActiveChip, type FilterValue, type FilterValues } from "@/components/filters/types";
import { bikeFilterGroups } from "@/components/filters/bikeGroups";
import type { BikeResponse } from "@/types/api";

const WISHLIST_KEY = "bikeWishlist";

function loadWishlist(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function toCatalogBike(b: BikeResponse): CatalogBike {
  return { ...mapBikeResponseToBike(b), ownership: b.ownership, createdAt: Date.parse(b.created_at) || 0 };
}

/** Shared state for the public catalog pages (/buy and /bikes). */
export function useCatalog(initialSearch = "") {
  const [filters, setFilters] = useState<CatalogFilters>({ ...EMPTY_FILTERS, query: initialSearch });
  const [sort, setSort] = useState<SortKey>("newest");
  const [wishlistedBikes, setWishlistedBikes] = useState<Set<string>>(loadWishlist);
  const [bikes, setBikes] = useState<CatalogBike[]>([]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(wishlistedBikes)));
  }, [wishlistedBikes]);

  useEffect(() => {
    const ctrl = new AbortController();
    getBikes(ctrl.signal)
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        // Ads are returned by the public endpoint; they do not belong in the catalog grid.
        setBikes(list.filter((b) => !b.is_ad).map(toCatalogBike));
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        toast.error(err instanceof Error ? err.message : "Could not load bikes.");
      });
    return () => ctrl.abort();
  }, []);

  const options = useMemo(() => catalogOptions(bikes), [bikes]);
  const groups = useMemo(() => bikeFilterGroups(options), [options]);
  const chips = useMemo(() => activeChips(groups, filters as unknown as FilterValues), [groups, filters]);
  const filteredBikes = useMemo(
    () => sortBikes(filterBikes(bikes, filters, options), sort),
    [bikes, filters, options, sort]
  );

  const setValues = (v: FilterValues) => setFilters(v as unknown as CatalogFilters);
  const reset = () => setValues(clearAll(groups));

  const handleWishlistToggle = (bikeId: string) => {
    setWishlistedBikes((prev) => {
      const next = new Set(prev);
      if (!next.delete(bikeId)) next.add(bikeId);
      return next;
    });
  };

  const filterProps = {
    options,
    values: filters,
    onChange: (id: string, value: FilterValue) => setFilters((f) => ({ ...f, [id]: value })),
    onReset: reset,
    activeCount: chips.length,
    resultCount: filteredBikes.length,
  };

  const gridProps = {
    bikes: filteredBikes,
    loadedCount: bikes.length,
    sort,
    onSortChange: setSort,
    chips,
    onRemoveChip: (chip: ActiveChip) => setValues(removeChip(groups, filters as unknown as FilterValues, chip)),
    onClearAll: reset,
  };

  return { filterProps, gridProps, filteredBikes, wishlistedBikes, handleWishlistToggle };
}
