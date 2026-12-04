import { useSearchParams } from "react-router-dom";
import FilterSidebar from "@/components/FilterSidebar";
import BikeGrid from "@/components/BikeGrid";
import BenefitsSection from "@/components/BenefitsSection";
import { useCatalog } from "@/hooks/use-catalog";

export default function Bikes() {
  const [params] = useSearchParams();
  // ?style=scooter pre-fills the search box; the API has no style field yet.
  const { filterProps, filteredBikes, wishlistedBikes, handleWishlistToggle } = useCatalog(
    params.get("style") ?? ""
  );

  return (
    <div className="min-h-screen bg-transparent">
      {/* Header */}
      <div className="bg-transparent border-b border-gray-200 py-6">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-black mb-2" style={{ fontFamily: "'Noto Serif', serif" }}>
            Browse Bikes
          </h1>
          <p className="text-gray-600">
            {filteredBikes.length} {filteredBikes.length === 1 ? "bike" : "bikes"} available
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <div className="lg:w-80 flex-shrink-0">
            <FilterSidebar {...filterProps} />
          </div>

          {/* Bike Grid */}
          <div className="flex-1">
            <BikeGrid
              bikes={filteredBikes}
              wishlistedBikes={wishlistedBikes}
              onWishlistToggle={handleWishlistToggle}
            />
          </div>
        </div>
      </div>

      {/* Benefits Section */}
      <BenefitsSection />
    </div>
  );
}

