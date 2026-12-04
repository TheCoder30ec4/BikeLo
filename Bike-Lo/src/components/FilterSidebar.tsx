import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal, Search } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { brands, yearOptions } from "@/data/mockBikes";
import { DEFAULT_PRICE_RANGE, PRICE_MAX } from "@/lib/catalog";

interface FilterSidebarProps {
  priceRange: [number, number];
  onPriceRangeChange: (range: [number, number]) => void;
  selectedBrands: string[];
  onBrandsChange: (brands: string[]) => void;
  selectedYear: number | null;
  onYearChange: (year: number | null) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red";
const chipBase = `min-h-9 rounded-full border px-3 text-sm font-semibold transition-colors motion-reduce:transition-none ${focusRing}`;
const chipOn = "border-brand-red bg-brand-red text-white";
const chipOff = "border-line bg-white text-brand-charcoal hover:border-brand-red hover:text-brand-red";
const labelClass = "text-sm font-bold text-brand-ink";

export default function FilterSidebar({
  priceRange,
  onPriceRangeChange,
  selectedBrands,
  onBrandsChange,
  selectedYear,
  onYearChange,
  searchQuery,
  onSearchChange,
}: FilterSidebarProps) {
  const [minPrice, setMinPrice] = useState(priceRange[0].toString());
  const [maxPrice, setMaxPrice] = useState(priceRange[1].toString());

  const handlePriceChange = (type: "min" | "max", value: string) => {
    const numValue = parseFloat(value) || (type === "max" ? PRICE_MAX : 0);
    if (type === "min") {
      setMinPrice(value);
      onPriceRangeChange([numValue, priceRange[1]]);
    } else {
      setMaxPrice(value);
      onPriceRangeChange([priceRange[0], numValue]);
    }
  };

  const handleBrandToggle = (brand: string) => {
    if (selectedBrands.includes(brand)) {
      onBrandsChange(selectedBrands.filter((b) => b !== brand));
    } else {
      onBrandsChange([...selectedBrands, brand]);
    }
  };

  const handleReset = () => {
    onSearchChange("");
    onPriceRangeChange(DEFAULT_PRICE_RANGE);
    setMinPrice(String(DEFAULT_PRICE_RANGE[0]));
    setMaxPrice(String(DEFAULT_PRICE_RANGE[1]));
    onBrandsChange([]);
    onYearChange(null);
  };

  // Rendered in both the desktop aside and the mobile sheet; only one is visible at a time,
  // so ids are suffixed per surface.
  const filterContent = (idp: string) => (
    <div className="space-y-7">
      <div className="space-y-2">
        <label htmlFor={`${idp}-search`} className={labelClass}>
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <Input
            id={`${idp}-search`}
            type="text"
            placeholder="Brand or model"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-11 rounded-lg border-line bg-white pl-9"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className={labelClass}>Price range</p>
          <span className="text-sm text-ink-muted">
            ₹{priceRange[0].toFixed(1)}L to ₹{priceRange[1].toFixed(1)}L
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            placeholder="Min"
            aria-label="Minimum price in lakhs"
            value={minPrice}
            onChange={(e) => handlePriceChange("min", e.target.value)}
            className="h-11 rounded-lg border-line bg-white text-sm"
            min={0}
            step={0.1}
          />
          <span className="text-ink-muted" aria-hidden="true">to</span>
          <Input
            type="number"
            placeholder="Max"
            aria-label="Maximum price in lakhs"
            value={maxPrice}
            onChange={(e) => handlePriceChange("max", e.target.value)}
            className="h-11 rounded-lg border-line bg-white text-sm"
            min={0}
            step={0.1}
          />
        </div>
        <div className="space-y-2 px-1">
          {(["Minimum", "Maximum"] as const).map((which, i) => (
            <input
              key={which}
              type="range"
              aria-label={`${which} price in lakhs`}
              min={0}
              max={PRICE_MAX}
              step={0.1}
              value={priceRange[i]}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onPriceRangeChange(i === 0 ? [v, priceRange[1]] : [priceRange[0], v]);
              }}
              className={`h-2 w-full cursor-pointer appearance-none rounded-full bg-line accent-brand-red ${focusRing}`}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className={labelClass}>Brand</p>
        <div className="flex max-h-52 flex-wrap gap-2 overflow-y-auto p-1">
          {brands.map((brand) => (
            <button
              type="button"
              aria-pressed={selectedBrands.includes(brand)}
              key={brand}
              onClick={() => handleBrandToggle(brand)}
              className={`${chipBase} ${selectedBrands.includes(brand) ? chipOn : chipOff}`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className={labelClass}>Year</p>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            aria-pressed={selectedYear === null}
            onClick={() => onYearChange(null)}
            className={`${chipBase} ${selectedYear === null ? chipOn : chipOff}`}
          >
            All
          </button>
          {yearOptions.map((opt) => (
            <button
              type="button"
              aria-pressed={selectedYear === opt.value}
              key={opt.value}
              onClick={() => onYearChange(opt.value)}
              className={`${chipBase} ${selectedYear === opt.value ? chipOn : chipOff}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <Button type="button" onClick={handleReset} className="h-11 w-full text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>
        Reset filters
      </Button>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Filters"
        className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-72 flex-shrink-0 flex-col gap-2 overflow-y-auto rounded-xl border border-line bg-white p-6 lg:flex xl:w-80"
      >
        <h2 className="text-3xl text-brand-ink">Filters</h2>
        <div className="border-t border-line pt-5">{filterContent("desktop")}</div>
      </aside>

      <div className="mb-6 block w-full lg:hidden">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="h-11 w-full gap-2 rounded-xl border-line bg-white text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>
              <SlidersHorizontal className="size-4 text-brand-red" aria-hidden="true" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] overflow-y-auto border-r border-line bg-white sm:w-[380px]">
            <SheetHeader>
              <SheetTitle className="text-3xl text-brand-ink">Filters</SheetTitle>
            </SheetHeader>
            <div className="p-4">{filterContent("mobile")}</div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
