import { useSearchParams } from "react-router-dom";
import FilterSidebar from "@/components/FilterSidebar";
import BikeGrid from "@/components/BikeGrid";
import BenefitsSection from "@/components/BenefitsSection";
import { useCatalog } from "@/hooks/use-catalog";

export default function Bikes() {
  const [params] = useSearchParams();
  // ?style=scooter pre-fills the search box; the API has no style field yet.
  const { filterProps, gridProps, filteredBikes, wishlistedBikes, handleWishlistToggle } = useCatalog(
    params.get("style") ?? ""
  );

  return (
    <div className="min-h-screen pt-16">
      <div className="border-b border-line bg-white/70 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="mb-2 text-5xl text-brand-ink sm:text-6xl">Browse bikes</h1>
          <p className="text-ink-muted" aria-live="polite">
            {filteredBikes.length} {filteredBikes.length === 1 ? "bike" : "bikes"} available
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          <FilterSidebar {...filterProps} />
          <div className="min-w-0 flex-1">
            <BikeGrid
              {...gridProps}
              wishlistedBikes={wishlistedBikes}
              onWishlistToggle={handleWishlistToggle}
              headingAs="h2"
            />
          </div>
        </div>
      </div>

      <BenefitsSection />
    </div>
  );
}
