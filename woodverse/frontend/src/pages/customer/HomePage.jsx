import { ArrowLeft } from "lucide-react";
import { TestimonialMarquee } from "../../components/TestimonialMarquee";
import { HomeNavbar } from "./home/HomeNavbar";
import { HomeHero } from "./home/HomeHero";
import { CategoriesSection, FeaturedProductsSection, ProductSection } from "./home/HomeCatalogSections";
import { HomeAboutSection } from "./home/HomeAboutSection";
import { TraditionalToolsSection } from "./home/TraditionalToolsSection";
import { MotionGuidelineSection } from "./home/MotionGuidelineSection";
import {
  AnimatedStat,
  FeaturesSection,
  HowItWorksSection,
  ServicesSection,
  StatsSection,
  VendorsSection,
} from "./home/HomePlatformSections";
import { FaqSection, PlatformPreviewSection, PricingSection } from "./home/HomePreviewAndPlans";
import { ContactSection, HomeFooter } from "./home/HomeContactAndFooter";

export { AnimatedStat, ProductSection };

const SectionDivider = () => (
  <hr className="mx-auto w-full max-w-[1400px] border-t border-brand-400/20 my-12" aria-hidden="true" />
);

export function HomePage({ addToCart, cartCount = 0 }) {
  const scrollTo = (id) => {
    document.querySelector(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="overflow-hidden bg-paper text-ink dark:bg-slate-950 dark:text-brand-50">
      <HomeNavbar onScrollTo={scrollTo} cartCount={cartCount} />
      <main id="main-content" className="overflow-hidden">
        <HomeHero onScrollTo={scrollTo} />
        <SectionDivider />
        <CategoriesSection />
        <FeaturedProductsSection addToCart={addToCart} />
        <SectionDivider />
        <HomeAboutSection />
        <TraditionalToolsSection />
        <ServicesSection />
        <FeaturesSection />
        <SectionDivider />
        <VendorsSection />
        <HowItWorksSection />
        <MotionGuidelineSection />
        <StatsSection />
        <SectionDivider />
        <PlatformPreviewSection />
        <TestimonialMarquee />
        <PricingSection />
        <FaqSection />
        <SectionDivider />
        <ContactSection />
      </main>
      <HomeFooter />

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        className="fixed bottom-6 right-6 z-30 grid h-10 w-10 place-items-center rounded-full bg-brand-400 text-slate-900 shadow-lg hover:bg-brand-300 transition-colors"
        aria-label="Scroll to top"
      >
        <ArrowLeft className="h-5 w-5 rotate-90" />
      </button>
    </div>
  );
}
