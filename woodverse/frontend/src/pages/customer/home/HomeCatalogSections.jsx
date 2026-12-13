import { ArrowRight } from "lucide-react";
import { navigate } from "../../../utils";
import { SectionHeading } from "../../../components/LayoutParts";
import { ProductCard } from "../../../components/ProductCard";
import { CroppedImage } from "../../../components/CroppedImage";
import { categories, products } from "../../../data/catalog";

const featuredProducts = products.filter((product) => product.stockType !== "out").slice(0, 6);

export function CategoriesSection() {
  return (
    <section id="categories" className="page-shell py-12" aria-labelledby="categories-heading">
      <SectionHeading id="categories-heading" title="Shop by room" subtitle="Start where your home needs it most." />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map(({ title, subtitle, crop, image, href }) => (
          <button
            key={title}
            onClick={() => navigate(href)}
            className="group relative overflow-hidden rounded-xl border border-line/30 shadow-sm transition-colors hover:shadow-md"
          >
            <div className="aspect-[4/3]">
              <CroppedImage
                crop={crop}
                src={image}
                label={title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-left text-brand-50">
              <h3 className="text-base font-medium">{title}</h3>
              <p className="text-sm text-brand-300/80">{subtitle}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

export function ProductSection({ id, title, subtitle, items, addToCart, columns = "grid-cols-3" }) {
  return (
    <section id={id} className="page-shell py-10" aria-labelledby={`${id}-heading`}>
      <SectionHeading id={`${id}-heading`} title={title} subtitle={subtitle} />
      <div className={`mt-8 grid gap-4 ${columns} max-lg:grid-cols-2 max-sm:grid-cols-1`}>
        {items.map((product) => (
          <ProductCard key={product.id} product={product} onAdd={addToCart} />
        ))}
      </div>
    </section>
  );
}

export function FeaturedProductsSection({ addToCart }) {
  return (
    <>
      <ProductSection
        id="featured"
        title="Featured woodcraft"
        subtitle="Hand-picked pieces from verified vendors, ready to order today."
        items={featuredProducts}
        addToCart={addToCart}
        columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      />
      <div className="page-shell -mt-4 pb-8 text-center">
        <button
          onClick={() => navigate("/shop")}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-400 px-5 font-medium text-forest dark:text-brand-300 hover:bg-brand-400 hover:text-slate-900 transition-colors"
        >
          View all products <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </>
  );
}
