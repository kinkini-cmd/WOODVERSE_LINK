import { useState } from "react";
import { Bell, Heart, ShoppingCart } from "lucide-react";
import { CroppedImage } from "./CroppedImage";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { formatPrice, navigate } from "../utils";
import { isRestockAlerted, isWishlisted, toggleRestockAlert, toggleWishlist } from "../lib/wishlist";

const generated = {
  desk: "from-amber-400/20 via-amber-600/10 to-slate-100",
  stool: "from-amber-300/20 via-amber-500/10 to-slate-100",
  gift: "from-amber-700/20 via-amber-900/10 to-slate-100",
  shelf: "from-amber-500/20 via-amber-700/10 to-slate-100",
};

export function ProductMedia({ product }) {
  if (product.image) {
    return <CroppedImage src={product.image} label={product.name} />;
  }

  if (product.crop) {
    return <CroppedImage crop={product.crop} label={product.name} />;
  }

  return (
    <div className={`grid h-full place-items-center bg-gradient-to-br ${generated[product.generated] || generated.gift} dark:from-amber-900/20 dark:via-amber-900/10 dark:to-slate-900`}>
      <span className="grid h-20 w-20 place-items-center rounded-full bg-white/80 text-xl font-extrabold text-action shadow-soft dark:bg-slate-800/80 dark:text-brand-100">
        {product.name.split(" ").map((word) => word[0]).join("").slice(0, 2)}
      </span>
    </div>
  );
}

export function ProductCard({ product, onAdd }) {
  const [saved, setSaved] = useState(() => isWishlisted(product.id, product.slugId));
  const [alerted, setAlerted] = useState(() => isRestockAlerted(product.id, product.slugId));

  const stockConfig = {
    in:    { bg: "bg-action",  text: "text-white" },
    low:   { bg: "bg-warning", text: "text-white" },
    out:   { bg: "bg-error",   text: "text-white" },
  }[product.stockType];

  const isOut = product.stockType === "out";

  return (
    <Card variant="interactive" className="group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[3/2] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <button onClick={() => navigate(`/products/${product.id}`)} className="block h-full w-full text-left" aria-label={`View details for ${product.name}`}>
          <ProductMedia product={product} />
        </button>

        <button
          onClick={() => setSaved(toggleWishlist(product))}
          className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full shadow-lg transition-all duration-200 ${saved ? "bg-error text-white" : "bg-white/90 text-action dark:bg-slate-800/90 dark:text-brand-100"} hover:scale-110`}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
        >
          <Heart className="h-5 w-5" fill={saved ? "currentColor" : "none"} strokeWidth={saved ? 0 : 2} />
        </button>

        <span className={`absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase text-white shadow-lg ${stockConfig.bg}`}>
          {product.stock}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-2">
        <button onClick={() => navigate(`/products/${product.id}`)} className="text-left">
          <h3 className="break-words text-base font-semibold leading-snug text-slate-900 transition-colors duration-200 group-hover:text-forest dark:text-slate-100 dark:group-hover:text-emerald-200">{product.name}</h3>
        </button>

        <p className="mt-2 break-words text-sm uppercase tracking-wide leading-snug text-slate-500 dark:text-slate-400">Vendor: {product.vendor}</p>

        {product.description && (
          <p className="mt-3 line-clamp-3 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">{product.description}</p>
        )}

        <div className="mt-3 flex min-h-7 flex-wrap gap-1.5">
          {product.tags.map((tag) => (
            <span key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{tag}</span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <strong className="min-w-0 break-words text-lg leading-tight text-action dark:text-brand-100">{formatPrice(product.price)}</strong>

          <div className="flex gap-2">
            <button
              onClick={() => {
                if (isOut) {
                  setAlerted(toggleRestockAlert(product));
                  return;
                }
                onAdd?.(product);
              }}
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 ${isOut ? "bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-500" : "bg-forest text-white hover:bg-forest/90 focus:ring-forest/50 dark:bg-forest dark:hover:bg-forest/80"}`}
              aria-label={isOut ? (alerted ? `Cancel restock alert for ${product.name}` : `Notify me when ${product.name} is available`) : `Add ${product.name} to cart`}
              aria-pressed={isOut ? alerted : undefined}
            >
              {isOut ? <Bell className="h-5 w-5" fill={alerted ? "currentColor" : "none"} strokeWidth={alerted ? 0 : 2} /> : <ShoppingCart className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}