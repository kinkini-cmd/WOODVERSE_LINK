import { HomeNavbar } from "./home/HomeNavbar";
import { HomeHero } from "./home/HomeHero";
import { CategoriesSection, FeaturedProductsSection, ProductSection } from "./home/HomeCatalogSections";
import { HowItWorksSection } from "./home/HomePlatformSections";
import { FaqSection } from "./home/HomePreviewAndPlans";
import { ContactSection, HomeFooter } from "./home/HomeContactAndFooter";

export { ProductSection };

const SectionDivider = () => (
  <hr className="mx-auto w-full max-w-[1400px] border-t border-brand-400/20 my-6" aria-hidden="true" />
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
        <FeaturedProductsSection addToCart={addToCart} />
        <CategoriesSection />
        <SectionDivider />
        <HowItWorksSection />
        <FaqSection />
        <ContactSection />
      </main>
      <HomeFooter />
    </div>
  );
}
