import Hero from "@/components/Hero";
import BrandMarquee from "@/components/BrandMarquee";
import BuySellSection from "@/components/BuySellSection";
import PremiumServices from "@/components/PremiumServices";
import PopularBikes from "@/components/PopularBikes";
import BrowseByStyle from "@/components/BrowseByStyle";
import HowItWorks from "@/components/landing/HowItWorks";
import ClosingCta from "@/components/landing/ClosingCta";

export default function Home() {
  return (
    <>
      <Hero />
      <BrandMarquee />
      <BuySellSection />
      <PremiumServices />
      <PopularBikes />
      <BrowseByStyle />
      <HowItWorks />
      <ClosingCta />
    </>
  );
}
