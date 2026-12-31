import { ArrowRight, Store, Warehouse } from "lucide-react";
import { navigate } from "../../../utils";

const PARTNER_LINKS = [
  { id: "vendor", label: "Vendor", description: "Sell your woodcraft", icon: Store, href: "/login?role=vendor&next=%2Fvendor-dashboard" },
  { id: "supplier", label: "Supplier", description: "Supply timber and materials", icon: Warehouse, href: "/login?role=supplier&next=%2Fsupplier" },
];

export function HomeHero({ onScrollTo }) {
  return (
    <section id="top" className="relative isolate bg-slate-950 text-brand-50" aria-labelledby="hero-heading">
      <div className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: "url('/assets/living-room-hero.webp')" }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/30" />
      <div className="page-shell py-16 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-brand-300">Furniture and gifts from Sri Lankan workshops</p>
          <h1 id="hero-heading" className="mt-4 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Build better woodcraft, together.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-brand-100">
            Shop handcrafted furniture and wooden gifts, and follow every order from the workshop to your door.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => navigate("/shop")}
              className="inline-flex h-12 items-center gap-2 rounded-md bg-brand-400 px-6 text-base font-semibold text-slate-900 transition-colors hover:bg-brand-300"
            >
              Shop furniture <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              onClick={() => onScrollTo("#how-it-works")}
              className="inline-flex h-12 items-center gap-2 rounded-md border border-white/40 bg-slate-950/40 px-6 text-base font-medium text-white transition-colors hover:bg-slate-900"
            >
              Learn more
            </button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/20 pt-5 text-sm">
            {PARTNER_LINKS.map(({ id, label, description, icon: Icon, href }) => (
              <a key={id} href={href} className="group inline-flex min-h-9 items-center gap-2 text-brand-100 hover:text-white" aria-label={`${label}: ${description}`}>
                <Icon className="h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                <span className="underline-offset-4 group-hover:underline">{description}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
