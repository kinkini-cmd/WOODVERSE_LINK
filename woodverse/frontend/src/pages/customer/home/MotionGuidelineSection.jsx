import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Factory,
  PackageCheck,
  Pause,
  Play,
  RotateCcw,
  ShoppingCart,
  Store,
  Truck,
  UserRound,
  Warehouse,
} from "lucide-react";
import { SectionHeading } from "../../../components/LayoutParts";
import { navigate } from "../../../utils";
import { OrderWorkflowGraph } from "./OrderWorkflowGraph";

const SCENES = [
  {
    id: "customer",
    role: "Customer Flow",
    badge: "Scene 01",
    title: "1. Customer orders from verified makers",
    narration:
      "Customers browse verified Sri Lankan woodcraft, choose in-stock or custom pieces, and place an order in one checkout flow.",
    icon: UserRound,
    accent: "bg-emerald-500",
    cards: [
      { label: "Selected Item", value: "Burmese Teak Dining Table", meta: "LKR 185,000 • Qty 1" },
      { label: "Stock Check", value: "Needs Manufacturing", meta: "Routed to Vendor Approval" },
      { label: "Order Status", value: "Confirmed #WV-1049", meta: "Live tracking enabled" },
    ],
    progress: 25,
    ctaLabel: "Browse Marketplace",
    ctaHref: "/shop",
  },
  {
    id: "vendor",
    role: "Vendor Dashboard",
    badge: "Scene 02",
    title: "2. Vendor approves & tracks workshop production",
    narration:
      "Inside the Vendor Dashboard, the maker reviews incoming orders, approves custom builds, and updates production stages from timber prep to finishing.",
    icon: Store,
    accent: "bg-brand-400",
    cards: [
      { label: "Incoming Order", value: "#WV-1049 • Approved", meta: "Work order #WO-312 created" },
      { label: "Workshop Stage", value: "Joinery & Polishing", meta: "68% complete • On schedule" },
      { label: "Material Need", value: "Teak Planks (Grade A)", meta: "PO sent to verified supplier" },
    ],
    progress: 55,
    ctaLabel: "Explore Vendor Flow",
    ctaHref: "/seller",
  },
  {
    id: "supplier",
    role: "Supplier Dashboard",
    badge: "Scene 03",
    title: "3. Supplier fulfills timber & material shipments",
    narration:
      "Inside the Supplier Dashboard, timber suppliers receive vendor purchase orders, allocate seasoned stock, and dispatch shipments with live delivery updates.",
    icon: Warehouse,
    accent: "bg-amber-500",
    cards: [
      { label: "Purchase Order", value: "PO-884 • 24 Teak Planks", meta: "From Ceylon Woodworks" },
      { label: "Dispatch Status", value: "In Transit → Workshop", meta: "Arriving today, 2:30 PM" },
      { label: "Quality Check", value: "Kiln-dried • 12% moisture", meta: "Verified batch certificate" },
    ],
    progress: 80,
    ctaLabel: "View Platform Features",
    ctaHref: "/features",
  },
  {
    id: "delivery",
    role: "Connected Delivery",
    badge: "Scene 04",
    title: "4. Quality check, dispatch & customer delivery",
    narration:
      "Once finishing is complete, the vendor schedules final delivery and the customer tracks every milestone—from workshop bench to front door.",
    icon: PackageCheck,
    accent: "bg-sky-500",
    cards: [
      { label: "Final Inspection", value: "Passed • Ready to Ship", meta: "Signed off by workshop lead" },
      { label: "Courier Handoff", value: "Dispatched to Colombo 07", meta: "Driver assigned • Live ETA" },
      { label: "Customer Update", value: "Delivered & Completed", meta: "Invoice ready in Profile" },
    ],
    progress: 100,
    ctaLabel: "Open Track Assistant",
    ctaHref: "/chatbot",
  },
];

const SCENE_DURATION_MS = 4500;

export function MotionGuidelineSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const interval = setInterval(() => {
      setTick((prev) => {
        if (prev + 100 >= SCENE_DURATION_MS) {
          setActiveIndex((idx) => (idx + 1) % SCENES.length);
          return 0;
        }
        return prev + 100;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const selectScene = (index) => {
    setActiveIndex(index);
    setTick(0);
  };

  const restart = () => {
    setActiveIndex(0);
    setTick(0);
    setIsPlaying(true);
  };

  const scene = SCENES[activeIndex];
  const SceneIcon = scene.icon;
  const sceneElapsedPct = Math.min(100, Math.round((tick / SCENE_DURATION_MS) * 100));

  return (
    <section
      id="guideline-video"
      className="page-shell py-14"
      aria-labelledby="guideline-video-heading"
    >
      <SectionHeading
        id="guideline-video-heading"
        title="Platform Guideline: How Customer, Vendor & Supplier Dashboards Work"
        subtitle="Watch the interactive motion walkthrough of a complete WoodVerse order from customer checkout to vendor workshop and supplier timber delivery."
      />

      <OrderWorkflowGraph />

      <div className="mt-8 overflow-hidden rounded-2xl border border-line/40 bg-slate-950 text-brand-50 shadow-2xl">
        {/* Top video player bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/80 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" aria-hidden="true" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="ml-2 text-xs font-medium text-brand-300">
              WoodVerse Motion Guideline • {scene.badge} of 04
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand-400 px-3 text-xs font-semibold text-slate-900 hover:bg-brand-300 transition-colors"
              aria-label={isPlaying ? "Pause walkthrough" : "Play walkthrough"}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={restart}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/15 px-3 text-xs font-medium text-brand-100 hover:bg-white/10 transition-colors"
              aria-label="Restart walkthrough"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
          </div>
        </div>

        {/* Animated motion canvas */}
        <div className="grid gap-6 p-6 lg:grid-cols-[1.15fr_.85fr] lg:p-8">
          <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800/80 p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/15 px-3 py-1 text-xs font-semibold text-brand-300">
                  <SceneIcon className="h-3.5 w-3.5" />
                  {scene.role}
                </span>
                <span className="text-xs font-medium tabular-nums text-brand-300/80">
                  Workflow {scene.progress}%
                </span>
              </div>

              <h3 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {scene.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                {scene.narration}
              </p>
            </div>

            {/* Animated dashboard cards */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {scene.cards.map((card, idx) => (
                <div
                  key={card.label}
                  className="rounded-lg border border-white/10 bg-white/5 p-3.5 transition-all duration-500"
                  style={{ transitionDelay: `${idx * 75}ms` }}
                >
                  <p className="text-[11px] font-medium uppercase tracking-wider text-brand-300/80">
                    {card.label}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-white">{card.value}</p>
                  <p className="mt-1 text-xs text-slate-400">{card.meta}</p>
                </div>
              ))}
            </div>

            {/* Overall pipeline progress */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1"><ShoppingCart className="h-3 w-3" /> Customer</span>
                <span className="inline-flex items-center gap-1"><Factory className="h-3 w-3" /> Vendor</span>
                <span className="inline-flex items-center gap-1"><Truck className="h-3 w-3" /> Supplier</span>
                <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Delivered</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-brand-400 transition-all duration-500"
                  style={{ width: `${scene.progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right chapter selector */}
          <div className="flex flex-col justify-between gap-3">
            <div className="grid gap-2.5">
              {SCENES.map((item, index) => {
                const Icon = item.icon;
                const active = index === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectScene(index)}
                    className={`relative overflow-hidden rounded-xl border p-4 text-left transition-all ${
                      active
                        ? "border-brand-400 bg-brand-400/10 shadow-md"
                        : "border-white/10 bg-white/5 hover:bg-white/10"
                    }`}
                    aria-current={active ? "step" : undefined}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                          active ? "bg-brand-400 text-slate-900" : "bg-white/10 text-brand-300"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-brand-300">
                            {item.role}
                          </span>
                          <span className="text-[11px] text-slate-400">{item.badge}</span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-white">{item.title}</p>
                      </div>
                    </div>
                    {active && (
                      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-brand-400 transition-all duration-100"
                          style={{ width: `${sceneElapsedPct}%` }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <ClipboardCheck className="h-4 w-4 text-forest dark:text-brand-300 shrink-0" />
                <span>Interactive role guide</span>
              </div>
              <button
                type="button"
                onClick={() => navigate(scene.ctaHref)}
                className="text-xs font-semibold text-brand-300 underline underline-offset-4 hover:text-brand-200"
              >
                {scene.ctaLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
