import HomeHero from "@/components/hero/HomeHero";
import BikeAssembly from "@/components/hero/BikeAssembly";
import BrandMarquee from "@/components/BrandMarquee";
import PremiumServices from "@/components/PremiumServices";
import PopularBikes from "@/components/PopularBikes";
import BrowseByStyle from "@/components/BrowseByStyle";
import BuySellSection from "@/components/BuySellSection";

export default function Home() {
  return (
    <>
      <HomeHero visual={<BikeAssembly />} />
      <BrandMarquee />
      <BuySellSection />
      <PremiumServices />
      <PopularBikes />
      <BrowseByStyle />
      
    </>
  );
}


