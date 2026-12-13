import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Check, CircleUserRound, PackageCheck, ShoppingCart, Store } from "lucide-react";

export function OrderWorkflowGraph() {
  const [flow, setFlow] = useState("idle");
  const timerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const runDemo = () => {
    window.clearTimeout(timerRef.current);
    setFlow("sending");
    timerRef.current = window.setTimeout(() => setFlow("received"), 1400);
  };

  const received = flow === "received";

  return (
    <div className="mt-7 overflow-hidden rounded-2xl border border-line/40 bg-slate-950 p-4 text-brand-50 shadow-xl sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-300">Order handoff</p>
          <h3 className="mt-1 text-lg font-bold text-white sm:text-xl">From customer checkout to vendor dashboard</h3>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">Interactive preview</span>
      </div>

      <div className="relative grid gap-0 lg:grid-cols-[minmax(0,1fr)_112px_minmax(0,1fr)] lg:items-center">
        <article className="relative z-10 rounded-xl border border-white/15 bg-slate-900 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-400/15 text-sky-300"><CircleUserRound className="h-5 w-5" /></span>
              Customer checkout
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Input</span>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-amber-400/15 text-amber-200"><ShoppingCart className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">Teak dining table</span>
              <span className="mt-0.5 block text-xs text-slate-400">Qty 1 · Ready to order</span>
            </span>
            <span className="text-xs font-semibold text-brand-200">LKR 185,000</span>
          </div>
          <button
            type="button"
            onClick={runDemo}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            {received ? <><Check className="h-4 w-4" /> Replay order flow</> : flow === "sending" ? "Sending order…" : <>Place order <ArrowRight className="h-4 w-4" /></>}
          </button>
        </article>

        <div className="relative mx-auto flex h-12 w-full items-center justify-center lg:h-14">
          <span className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/15 lg:left-0 lg:top-1/2 lg:h-0.5 lg:w-full lg:translate-x-0 lg:-translate-y-1/2" aria-hidden="true" />
          <span className="relative z-[1] grid h-7 w-7 place-items-center rounded-full border border-white/15 bg-slate-900 text-brand-300" aria-hidden="true">
            <ArrowDown className="h-4 w-4 lg:hidden" />
            <ArrowRight className="hidden h-4 w-4 lg:block" />
          </span>
          {flow === "sending" && <span className="order-flow-packet absolute z-[2] h-3 w-3 rounded-full bg-brand-300 shadow-[0_0_16px_rgba(110,231,183,0.9)]" aria-hidden="true" />}
        </div>

        <article className={`relative z-10 rounded-xl border p-4 transition-colors duration-500 sm:p-5 ${received ? "border-emerald-400/60 bg-emerald-950/35" : "border-white/15 bg-slate-900"}`} aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-400/15 text-brand-300"><Store className="h-5 w-5" /></span>
              Vendor dashboard
            </div>
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${received ? "bg-emerald-400/15 text-emerald-200" : "bg-white/5 text-slate-400"}`}>
              {received ? "1 new order" : "Waiting"}
            </span>
          </div>
          <div className={`mt-4 rounded-lg border p-3 transition-all duration-500 ${received ? "border-emerald-300/30 bg-emerald-400/10" : "border-dashed border-white/15 bg-white/[0.03]"}`}>
            {received ? (
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-emerald-400/15 text-emerald-200"><PackageCheck className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-emerald-200">New customer order</span>
                  <span className="mt-1 block text-sm font-bold text-white">WV-2084 · Teak dining table</span>
                  <span className="mt-1 block text-xs text-slate-300">Qty 1 · Open to review and accept</span>
                </span>
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" aria-hidden="true" />
              </div>
            ) : (
              <div className="flex min-h-[58px] items-center gap-3 text-sm text-slate-400">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-white/5 text-slate-500"><PackageCheck className="h-5 w-5" /></span>
                The order appears here for the vendor to review.
              </div>
            )}
          </div>
        </article>
      </div>
      <p className="mt-4 text-center text-xs text-slate-400">Demo only — tap “Place order” to animate the handoff. No real order is created.</p>
      <style>{`
        @keyframes order-flow-down {
          0% { top: -0.25rem; opacity: 0; }
          12% { opacity: 1; }
          100% { top: calc(100% - 0.5rem); opacity: 1; }
        }
        @keyframes order-flow-right {
          0% { left: -0.25rem; opacity: 0; }
          12% { opacity: 1; }
          100% { left: calc(100% - 0.5rem); opacity: 1; }
        }
        .order-flow-packet { top: -0.25rem; left: calc(50% - 0.375rem); animation: order-flow-down 1.3s ease-in-out forwards; }
        @media (min-width: 1024px) {
          .order-flow-packet { top: calc(50% - 0.375rem); left: -0.25rem; animation-name: order-flow-right; }
        }
        @media (prefers-reduced-motion: reduce) {
          .order-flow-packet { animation-duration: 0.01ms; }
        }
      `}</style>
    </div>
  );
}
