import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Factory,
  MessageSquare,
  PackageCheck,
  Search,
  Shield,
  ShoppingCart,
  Star,
  Store,
  Truck,
  UserRound,
  Warehouse,
} from "lucide-react";
import { navigate } from "../../../utils";
import { SectionHeading } from "../../../components/LayoutParts";
import { vendors } from "../../../data/catalog";

const FEATURES = [
  [ShoppingCart, "Customer marketplace", "Discover verified furniture, compare products, and order with confidence."],
  [Store, "Vendor operations", "Manage catalog, quotations, customer orders, and vendor approvals."],
  [Warehouse, "Supplier network", "Connect available timber and materials to real production demand."],
  [PackageCheck, "Order fulfillment", "Move every order from stock decision to shipment and delivery."],
  [Factory, "Production tracking", "Create work orders only when manufacturing is needed and approved."],
  [Shield, "Document verification", "Keep vendor and supplier registration documents in one review flow."],
  [BarChart3, "Business insights", "See sales, inventory, delivery, and supplier performance clearly."],
  [MessageSquare, "Real-time communication", "Keep customers, vendors, and suppliers aligned with live updates."],
];

const WORKFLOW_STEPS = [
  [Search, "Discover", "Customers find the right product or material."],
  [ClipboardList, "Coordinate", "Vendors review stock and supplier availability."],
  [Factory, "Create", "Approved manufacturing work becomes production tracking."],
  [Truck, "Deliver", "Shipments move to the customer with clear status updates."],
];

const PLATFORM_STATS = [
  { value: 2400, suffix: "+", label: "Orders fulfilled", detail: "From first click to delivery" },
  { value: 184, suffix: "", label: "Verified vendors", detail: "Crafting across Sri Lanka" },
  { value: 42, suffix: "", label: "Material suppliers", detail: "Supporting production demand" },
  { value: 96.8, suffix: "%", label: "On-time delivery", detail: "Across active shipments" },
];

export function ServicesSection() {
  return (
    <section id="services" className="page-shell py-12 border-y border-line/30 bg-paper dark:bg-slate-950/50" aria-labelledby="services-heading">
      <div className="page-shell">
        <SectionHeading
          id="services-heading"
          title="One platform for customers"
          subtitle="Browse woodcraft products, track orders, and move from discovery to delivery in one connected flow."
        />
        <div className="mt-8 grid gap-4">
          <article className="group grid gap-3 rounded-xl border border-line/30 bg-paper p-5 shadow-sm transition-shadow hover:shadow-md dark:bg-slate-900/50">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-400/10 text-forest dark:text-brand-300 transition-colors group-hover:bg-brand-400 group-hover:text-slate-900">
              <UserRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-medium">Customers</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Discover verified furniture, place orders, and follow every step through production and delivery.
              </p>
            </div>
            <button
              onClick={() => navigate("/shop")}
              className="inline-flex h-9 w-fit items-center gap-2 rounded-md bg-brand-400 px-4 text-sm font-medium text-slate-900 hover:bg-brand-300 transition-colors"
            >
              Browse marketplace <ArrowRight className="h-3 w-3 shrink-0" />
            </button>
          </article>
        </div>
      </div>
    </section>
  );
}

export function FeaturesSection() {
  return (
    <section id="features" className="page-shell py-12 bg-brand-400/5 dark:bg-brand-400/10" aria-labelledby="features-heading">
      <div className="page-shell">
        <SectionHeading id="features-heading" title="Everything your operation needs" subtitle="One workspace for commerce, coordination, and growth." />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([Icon, title, detail]) => (
            <article key={title} className="group rounded-xl border border-line/30 bg-paper p-5 shadow-sm transition-shadow hover:shadow-md dark:bg-slate-900/50">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-400/10 text-forest dark:text-brand-300 transition-colors group-hover:bg-brand-400 group-hover:text-slate-900">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-medium">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VendorsSection() {
  return (
    <section id="vendors" className="page-shell py-12" aria-labelledby="vendors-heading">
      <SectionHeading id="vendors-heading" title="Meet the makers" subtitle="Verified workshops behind every piece on WoodVerse." />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {vendors.map(({ initials, name, rating, description }) => (
          <article key={name} className="group rounded-xl border border-line/30 bg-paper p-5 shadow-sm transition-shadow hover:shadow-md dark:bg-slate-900/50">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-400/10 text-forest dark:text-brand-300 font-bold text-lg transition-colors group-hover:bg-brand-400 group-hover:text-slate-900">
              {initials}
            </div>
            <h3 className="mt-3 text-base font-medium">{name}</h3>
            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-forest dark:text-brand-300">
              <Star className="h-4 w-4 fill-current shrink-0" /> {rating}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{description}</p>
          </article>
        ))}
      </div>
      <div className="mt-8 text-center">
        <button
          onClick={() => navigate("/shop")}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-brand-400 px-5 font-medium text-forest dark:text-brand-300 hover:bg-brand-400 hover:text-slate-900 transition-colors"
        >
          Shop from all vendors <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </section>
  );
}

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="page-shell py-12" aria-labelledby="how-it-works-heading">
      <SectionHeading id="how-it-works-heading" title="How WoodVerse works" subtitle="A simple flow that keeps every handoff visible." />
      <div className="mt-10 relative">
        <div className="hidden md:absolute left-[10%] right-[10%] top-[36px] h-px bg-brand-400/20" aria-hidden="true" />
        <div className="grid gap-6 md:grid-cols-4">
          {WORKFLOW_STEPS.map(([Icon, title, detail], index) => (
            <article key={title} className="relative flex flex-col items-center text-center">
              <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-xl bg-paper border border-line/30 shadow-sm transition-shadow hover:shadow-md dark:bg-slate-900/50 dark:border-line/20">
                <Icon className="h-6 w-6 text-forest dark:text-brand-300" />
              </div>
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-brand-400 text-xs font-bold text-slate-900 ring-2 ring-paper dark:ring-slate-950">
                {index + 1}
              </span>
              <h3 className="mt-4 text-lg font-medium">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted max-w-xs">{detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function StatsSection() {
  return (
    <section className="page-shell py-12 bg-slate-950 text-brand-50" aria-labelledby="stats-heading">
      <h2 id="stats-heading" className="sr-only">Platform statistics</h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {PLATFORM_STATS.map(({ value, suffix, label, detail }) => (
          <article key={label} className="border-l-2 border-brand-400/30 pl-6">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-medium tabular-nums">{value.toLocaleString()}</span>
              <span className="text-3xl font-medium">{suffix}</span>
            </div>
            <h3 className="mt-1 font-medium">{label}</h3>
            <p className="mt-0.5 text-sm text-brand-300/70">{detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function AnimatedStat({ value, suffix = "" }) {
  const [displayValue, setDisplayValue] = useState(0);
  const statRef = useRef(null);
  const hasStarted = useRef(false);

  useEffect(() => {
    const element = statRef.current;
    if (!element) return undefined;

    const finish = () => {
      if (hasStarted.current) return;
      hasStarted.current = true;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || typeof IntersectionObserver === "undefined") {
        setDisplayValue(value);
        return;
      }

      const startTime = performance.now();
      const duration = 1200;
      const animate = (currentTime) => {
        const progress = Math.min((currentTime - startTime) / duration, 1);
        const easedProgress = 1 - (1 - progress) ** 3;
        setDisplayValue(value * easedProgress);
        if (progress < 1) window.requestAnimationFrame(animate);
      };
      window.requestAnimationFrame(animate);
    };

    if (typeof IntersectionObserver === "undefined") {
      finish();
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          finish();
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [value]);

  const formattedValue = Number.isInteger(value)
    ? Math.round(displayValue).toLocaleString()
    : displayValue.toFixed(1);

  return (
    <strong ref={statRef} className="text-2xl font-medium tabular-nums text-forest dark:text-brand-300">
      {formattedValue}
      {suffix}
    </strong>
  );
}
