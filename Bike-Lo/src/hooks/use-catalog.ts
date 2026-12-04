import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getBikes, mapBikeResponseToBike } from "@/services/bikeService";
import { DEFAULT_PRICE_RANGE, filterBikes } from "@/lib/catalog";
import type { Bike } from "@/types/bike";

const WISHLIST_KEY = "bikeWishlist";

function loadWishlist(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

/** Shared state for the public catalog pages (/buy and /bikes). */
export function useCatalog(initialSearch = "") {
  const [priceRange, setPriceRange] = useState<[number, number]>(DEFAULT_PRICE_RANGE);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [wishlistedBikes, setWishlistedBikes] = useState<Set<string>>(loadWishlist);
  const [bikes, setBikes] = useState<Bike[]>([]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(Array.from(wishlistedBikes)));
  }, [wishlistedBikes]);

  useEffect(() => {
    const ctrl = new AbortController();
    getBikes(ctrl.signal)
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        // Ads are returned by the public endpoint; they do not belong in the catalog grid.
        setBikes(list.filter((b) => !b.is_ad).map(mapBikeResponseToBike));
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        toast.error(err instanceof Error ? err.message : "Could not load bikes.");
      });
    return () => ctrl.abort();
  }, []);

  const filteredBikes = useMemo(
    () =>
      filterBikes(bikes, {
        priceRange,
        brands: selectedBrands,
        minYear: selectedYear,
        query: searchQuery,
      }),
    [bikes, priceRange, selectedBrands, selectedYear, searchQuery]
  );

  const handleWishlistToggle = (bikeId: string) => {
    setWishlistedBikes((prev) => {
      const next = new Set(prev);
      if (!next.delete(bikeId)) next.add(bikeId);
      return next;
    });
  };

  const filterProps = {
    priceRange,
    onPriceRangeChange: setPriceRange,
    selectedBrands,
    onBrandsChange: setSelectedBrands,
    selectedYear,
    onYearChange: setSelectedYear,
    searchQuery,
    onSearchChange: setSearchQuery,
  };

  return { filterProps, filteredBikes, wishlistedBikes, handleWishlistToggle };
}
