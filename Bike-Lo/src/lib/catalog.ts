import type { Bike } from "@/types/bike";

/** Upper end of the price slider, in lakhs. At this value the upper bound means "no cap". */
export const PRICE_MAX = 10;
export const DEFAULT_PRICE_RANGE: [number, number] = [0, PRICE_MAX];

export interface CatalogFilters {
  priceRange: [number, number];
  brands: string[];
  minYear: number | null;
  query: string;
}

export function filterBikes(bikes: Bike[], f: CatalogFilters): Bike[] {
  const q = f.query.trim().toLowerCase();
  return bikes.filter((bike) => {
    if (bike.price < f.priceRange[0]) return false;
    if (f.priceRange[1] < PRICE_MAX && bike.price > f.priceRange[1]) return false;
    if (f.brands.length > 0 && !f.brands.includes(bike.brand)) return false;
    if (f.minYear !== null && bike.year < f.minYear) return false;
    if (q && !`${bike.brand} ${bike.model} ${bike.variant}`.toLowerCase().includes(q)) return false;
    return true;
  });
}
