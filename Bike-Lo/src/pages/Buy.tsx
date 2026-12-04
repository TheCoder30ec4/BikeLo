import FilterSidebar from "@/components/FilterSidebar";
import BikeGrid from "@/components/BikeGrid";
import BenefitsSection from "@/components/BenefitsSection";
import { useCatalog } from "@/hooks/use-catalog";

export default function Buy() {
  const { filterProps, filteredBikes, wishlistedBikes, handleWishlistToggle } = useCatalog();

  return (
    <div className="min-h-screen pt-16">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-10">
        {/* One sidebar instance: aside on desktop, sheet trigger on mobile. */}
        <FilterSidebar {...filterProps} />
        <div className="min-w-0 flex-1">
          <BikeGrid
            bikes={filteredBikes}
            wishlistedBikes={wishlistedBikes}
            onWishlistToggle={handleWishlistToggle}
          />
        </div>
      </div>
      <BenefitsSection />
    </div>
  );
}
