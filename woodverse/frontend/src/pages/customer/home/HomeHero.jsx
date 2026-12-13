import { ArrowRight, BarChart3, PackageCheck, Play, Store, UserRound, Warehouse } from "lucide-react";
import { navigate } from "../../../utils";

const HERO_METRICS = [
  ["Orders fulfilled", "2,400", "+18% vs last month"],
  ["In production", "36", "On track"],
  ["Verified suppliers", "42", "Active"],
];

const FULFILLMENT_BARS = [42, 58, 49, 76, 64, 88, 72];
const ROLE_CHOICES = [
  { id: "customer", label: "Customer", description: "Browse and shop furniture", icon: UserRound, href: "/shop" },
  { id: "vendor", label: "Vendor", description: "Manage your woodcraft business", icon: Store, href: "/login?role=vendor&next=%2Fvendor-dashboard" },
  { id: "supplier", label: "Supplier", description: "Supply timber and materials", icon: Warehouse, href: "/login?role=supplier&next=%2Fsupplier" },
];

export function HomeHero({ onScrollTo }) {
  return (
    <section id="top" className="relative isolate min-h-[640px] bg-slate-950 text-brand-50" aria-labelledby="hero-heading">
      <div className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: "url('/assets/site-hero.webp')" }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950 via-slate-950/80 to-transparent" />
      <div className="page-shell grid min-h-[640px] items-center gap-12 py-16 lg:grid-cols-[1fr_520px]">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-brand-300">The connected woodcraft platform</p>
          <h1 id="hero-heading" className="mt-4 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Build better woodcraft, together.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-brand-300">
            WoodVerse connects customers, verified vendors, and material suppliers in one workflow — from first search to final delivery.
          </p>
          <div className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-brand-200">Who are you?</h2>
            <div className="grid gap-2 sm:grid-cols-3">
              {ROLE_CHOICES.map(({ id, label, description, icon: Icon, href }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(href)}
                  className="group flex min-h-[76px] items-center gap-3 rounded-lg border border-white/20 bg-slate-950/55 px-3 py-3 text-left transition hover:border-brand-300/70 hover:bg-slate-900/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                  aria-label={`${label}: ${description}`}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-brand-400/15 text-brand-300 transition group-hover:bg-brand-400 group-hover:text-slate-950">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-white">{label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-brand-200">{description}</span>
                  </span>
                  <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-brand-300 opacity-70 transition group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={() => onScrollTo("#about")}
              className="inline-flex h-11 items-center gap-2 rounded-md border border-line bg-transparent px-6 text-base font-medium text-brand-50 hover:bg-line/50 transition-colors"
            >
              <Play className="h-4 w-4 shrink-0" /> Learn more
            </button>
          </div>
        </div>

        <div className="relative">
          <div className="aspect-[4/3] rounded-xl border border-line/30 bg-slate-900/50 shadow-2xl overflow-hidden backdrop-blur-sm">
            <div className="h-full flex items-center justify-center p-8">
              <div className="w-full max-w-md space-y-4">
                <div className="flex items-center justify-between border-b border-line/30 px-2 py-2">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="h-2 w-2 rounded-full bg-brand-400" /> WoodVerse workspace
                  </span>
                  <span className="text-xs font-medium text-brand-400">Live</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {HERO_METRICS.map(([label, value, note]) => (
                    <div key={label} className="rounded-lg border border-line/30 bg-slate-900/50 p-3">
                      <p className="text-[11px] font-medium text-brand-400">{label}</p>
                      <p className="mt-1 text-2xl font-medium tabular-nums">{value}</p>
                      <p className="text-[11px] font-medium text-brand-400">{note}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-[1.2fr_.8fr] gap-3">
                  <div className="rounded-lg border border-line/30 bg-slate-900/50 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Fulfillment overview</span>
                      <BarChart3 className="h-4 w-4 text-brand-400" />
                    </div>
                    <div className="flex h-24 items-end gap-1.5">
                      {FULFILLMENT_BARS.map((height, index) => (
                        <div
                          key={index}
                          className="flex-1 rounded-t bg-brand-400/60"
                          style={{ height: `${height}%`, opacity: index === 5 ? 1 : 0.5 }}
                        />
                      ))}
                    </div>
                    <div className="flex justify-between text-[10px] font-medium text-brand-400/70 mt-2">
                      <span>Mon</span>
                      <span>Sun</span>
                    </div>
                  </div>
                  <div className="rounded-lg border border-line/30 bg-brand-400/10 p-3 text-brand-300">
                    <div className="flex items-center justify-between">
                      <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-400/20">
                        <PackageCheck className="h-5 w-5" />
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-medium tabular-nums">96.8%</p>
                        <p className="text-xs font-medium">On-time delivery</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
