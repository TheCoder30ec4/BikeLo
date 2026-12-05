import type { FilterGroup } from "./types";
import { KM_PRESETS, OWNERSHIP_OPTIONS, type CatalogOptions } from "@/lib/catalog";

/** Lakhs to a short rupee label: 0.4 is ₹40k, 1.5 is ₹1.5L. */
const rupees = (lakhs: number) => (lakhs < 1 ? `₹${Math.round(lakhs * 100)}k` : `₹${+lakhs.toFixed(2)}L`);

/** Filter panel config for the bike catalog. */
export function bikeFilterGroups({ brands, priceBounds, yearBounds }: CatalogOptions): FilterGroup[] {
  const [pMin, pMax] = priceBounds;
  return [
    { id: "query", type: "search", label: "Search", placeholder: "Brand or model" },
    {
      id: "price",
      type: "range",
      label: "Price",
      min: pMin,
      max: pMax,
      step: 0.05,
      format: rupees,
      presets: [
        { label: "Under ₹50k", value: [pMin, 0.5] },
        { label: "₹50k–1L", value: [0.5, 1] },
        { label: "₹1L–2L", value: [1, 2] },
        { label: "₹2L+", value: [2, pMax] },
      ],
    },
    { id: "brands", type: "chips", label: "Brand", options: brands.map((b) => ({ value: b, label: b })) },
    { id: "years", type: "range", label: "Year", min: yearBounds[0], max: yearBounds[1], step: 1, format: String },
    { id: "km", type: "chips", label: "KM driven", multi: false, options: KM_PRESETS.map((p) => ({ value: p.id, label: p.label })) },
    { id: "ownership", type: "chips", label: "Ownership", options: OWNERSHIP_OPTIONS },
  ];
}
