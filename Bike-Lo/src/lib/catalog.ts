import type { Bike } from "@/types/bike";

/** A bike plus the fields the catalog filters and sorts on. `id` is opaque, never compared numerically. */
export interface CatalogBike extends Bike {
  /** 1 = first owner, 2 = second, 3 = third or more. */
  ownership: number;
  /** Epoch ms of the listing, 0 when the API date is unreadable. */
  createdAt: number;
}

export type Range = [number, number];

export interface CatalogFilters {
  query: string;
  /** Lakhs. null = untouched. A bound sitting on the data bound means "no cap". */
  price: Range | null;
  years: Range | null;
  brands: string[];
  /** Ids from KM_PRESETS, at most one. */
  km: string[];
  /** "1", "2", "3" (3 means 3+). */
  ownership: string[];
}

export const EMPTY_FILTERS: CatalogFilters = {
  query: "",
  price: null,
  years: null,
  brands: [],
  km: [],
  ownership: [],
};

export type SortKey = "newest" | "price-asc" | "price-desc" | "year-desc";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "year-desc", label: "Year: newest" },
];

/** Half-open [min, max) in km; max null = no upper limit. */
export const KM_PRESETS: { id: string; label: string; min: number; max: number | null }[] = [
  { id: "lt5", label: "Under 5,000 km", min: 0, max: 5_000 },
  { id: "5-15", label: "5,000 to 15,000 km", min: 5_000, max: 15_000 },
  { id: "15-30", label: "15,000 to 30,000 km", min: 15_000, max: 30_000 },
  { id: "gt30", label: "30,000 km and above", min: 30_000, max: null },
];

export const OWNERSHIP_OPTIONS = [
  { value: "1", label: "1st owner" },
  { value: "2", label: "2nd owner" },
  { value: "3", label: "3rd or more" },
];

export interface CatalogOptions {
  brands: string[];
  priceBounds: Range;
  yearBounds: Range;
}

const PRICE_STEP = 0.5;
/** Keeps the "₹2L+" preset meaningful on a small catalog. */
const PRICE_FLOOR_MAX = 2.5;

export function catalogOptions(bikes: CatalogBike[]): CatalogOptions {
  const brands = [...new Set(bikes.map((b) => b.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const maxPrice = bikes.reduce((m, b) => Math.max(m, b.price), 0);
  const years = bikes.map((b) => b.year);
  return {
    brands,
    priceBounds: [0, Math.max(PRICE_FLOOR_MAX, Math.ceil(maxPrice / PRICE_STEP) * PRICE_STEP)],
    yearBounds: years.length ? [Math.min(...years), Math.max(...years)] : [0, 0],
  };
}

export function filterBikes(bikes: CatalogBike[], f: CatalogFilters, o: CatalogOptions): CatalogBike[] {
  const q = f.query.trim().toLowerCase();
  const km = KM_PRESETS.find((p) => p.id === f.km[0]);
  return bikes.filter((bike) => {
    if (f.price) {
      if (bike.price < f.price[0]) return false;
      if (f.price[1] < o.priceBounds[1] && bike.price > f.price[1]) return false;
    }
    if (f.years && (bike.year < f.years[0] || bike.year > f.years[1])) return false;
    if (f.brands.length > 0 && !f.brands.includes(bike.brand)) return false;
    if (km && (bike.kmsDriven < km.min || (km.max !== null && bike.kmsDriven >= km.max))) return false;
    if (f.ownership.length > 0 && !f.ownership.includes(String(Math.min(bike.ownership, 3)))) return false;
    if (q && !`${bike.brand} ${bike.model} ${bike.variant}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

const sorters: Record<SortKey, (a: CatalogBike, b: CatalogBike) => number> = {
  newest: (a, b) => b.createdAt - a.createdAt,
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  "year-desc": (a, b) => b.year - a.year,
};

/** Returns a new array; ties keep input order. */
export function sortBikes(bikes: CatalogBike[], key: SortKey): CatalogBike[] {
  return [...bikes].sort(sorters[key]);
}
