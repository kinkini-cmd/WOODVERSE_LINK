import {
  BarChart3,
  ClipboardList,
  Factory,
  MessageSquare,
  PackageCheck,
  Search,
  Shield,
  ShoppingCart,
  Store,
  Truck,
  Warehouse,
} from "lucide-react";
import { SectionHeading } from "../../../components/LayoutParts";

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

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="page-shell py-12" aria-labelledby="how-it-works-heading">
      <SectionHeading id="how-it-works-heading" title="How WoodVerse works" subtitle="A simple flow that keeps every handoff visible." />
      <div className="mt-10 relative">
        <div className="hidden md:absolute left-[10%] right-[10%] top-[36px] h-px bg-brand-400/20" aria-hidden="true" />
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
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
