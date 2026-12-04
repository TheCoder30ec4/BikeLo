import FilterSidebar from "@/components/FilterSidebar";
import BikeGrid from "@/components/BikeGrid";
import BenefitsSection from "@/components/BenefitsSection";
import { useCatalog } from "@/hooks/use-catalog";

export default function Buy() {
  const { filterProps, filteredBikes, wishlistedBikes, handleWishlistToggle } = useCatalog();

  return (
    <div className="flex min-h-screen pt-16">
      {/* Sidebar — sticky, full height (desktop only; mobile uses Sheet) */}
      <div className="hidden lg:block flex-shrink-0 px-4 sm:px-6 py-8">
        <FilterSidebar {...filterProps} />
      </div>

      {/* Main content */}
      <div className="flex-1 px-4 sm:px-6 lg:px-10 py-8 space-y-10 overflow-y-auto">
        {/* Mobile filter trigger */}
        <div className="block lg:hidden">
          <FilterSidebar {...filterProps} />
        </div>

        {/* Bike grid with catalog header */}
        <BikeGrid
          bikes={filteredBikes}
          wishlistedBikes={wishlistedBikes}
          onWishlistToggle={handleWishlistToggle}
        />

        {/* Benefits */}
        <BenefitsSection />
      </div>
    </div>
  );
}
