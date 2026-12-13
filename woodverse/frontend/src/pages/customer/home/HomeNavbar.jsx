import { useState } from "react";
import { Menu, ShoppingCart, X } from "lucide-react";
import { navigate } from "../../../utils";

const HOME_LINKS = [
  ["Home", "#top"],
  ["Shop", "/shop"],
  ["Features", "#features"],
  ["About", "#about"],
  ["Services", "#services"],
  ["How It Works", "#how-it-works"],
  ["Pricing", "#pricing"],
  ["FAQ", "#faq"],
  ["Contact", "#contact"],
];

export function HomeNavbar({ onScrollTo, cartCount = 0 }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (event, target) => {
    setMobileMenuOpen(false);
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (target.startsWith("#")) {
      onScrollTo(target);
    } else {
      navigate(target);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line/50 bg-paper/90 backdrop-blur-sm dark:bg-slate-950/95 dark:border-line/30">
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(event) => handleLinkClick(event, "#top")}
          className="flex items-center gap-3 text-left text-ink dark:text-brand-50"
        >
          <img src="/assets/woodverse-logo.webp" alt="" className="h-8 w-8 rounded-md object-cover" />
          <span className="font-medium text-lg">WoodVerse</span>
        </a>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-line lg:hidden"
          aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileMenuOpen}
          aria-controls="home-navigation"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <nav
          id="home-navigation"
          aria-label="Primary navigation"
          className={`${
            mobileMenuOpen
              ? "absolute left-4 right-4 top-16 grid rounded-xl border border-line bg-paper p-4 shadow-lg"
              : "hidden"
          } items-center gap-1 lg:static lg:flex lg:bg-transparent lg:p-0 lg:shadow-none`}
        >
          {HOME_LINKS.map(([item, target]) => (
            <a
              key={item}
              href={target}
              onClick={(event) => handleLinkClick(event, target)}
              className="rounded-lg px-3 py-2 text-left text-sm font-medium text-muted transition-colors hover:bg-line hover:text-ink dark:hover:bg-line/50 dark:hover:text-brand-50"
            >
              {item}
            </a>
          ))}
          <div className="mt-3 grid gap-2 border-t border-line pt-3 lg:ml-3 lg:mt-0 lg:flex lg:items-center lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
            <a
              href="/cart"
              onClick={(event) => handleLinkClick(event, "/cart")}
              className="relative inline-flex items-center justify-center rounded-lg p-2 text-muted hover:bg-line hover:text-ink dark:hover:bg-line/50 dark:hover:text-brand-50"
              aria-label="Cart"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-400 px-1 text-[10px] font-bold text-slate-900">
                  {cartCount}
                </span>
              )}
            </a>
            <a
              href="/login"
              onClick={(event) => handleLinkClick(event, "/login")}
              className="rounded-lg px-4 py-2 text-sm font-medium text-muted hover:bg-line dark:hover:bg-line/50"
            >
              Sign in
            </a>
            <a
              href="/login"
              onClick={(event) => handleLinkClick(event, "/login")}
              className="rounded-lg bg-brand-400 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-brand-300 transition-colors"
            >
              Get started
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
