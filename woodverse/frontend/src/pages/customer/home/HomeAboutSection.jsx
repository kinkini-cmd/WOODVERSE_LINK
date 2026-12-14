import { ArrowRight, Users, Zap } from "lucide-react";
import { navigate } from "../../../utils";

export function HomeAboutSection() {
  return (
    <section id="about" className="page-shell py-12 lg:py-16" aria-labelledby="about-heading">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <div>
          <h2 id="about-heading" className="text-3xl font-bold leading-tight sm:text-4xl">
            A better way to move ideas from timber to home.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            We are building the operating layer for modern woodcraft. Customers discover honest products, vendors get the tools to fulfill and manufacture confidently, and suppliers know exactly where materials are needed.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              onClick={() => navigate("/shop")}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-400 px-5 font-medium text-slate-900 hover:bg-brand-300 transition-colors"
            >
              Explore the marketplace <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
            <a href="#traditional-tools" className="font-medium text-forest dark:text-brand-300 underline underline-offset-4">
              Explore traditional tools
            </a>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <article className="rounded-xl border border-line/30 bg-paper p-5 shadow-sm dark:bg-slate-900/50">
            <Zap className="h-6 w-6 text-forest dark:text-brand-300" />
            <h3 className="mt-3 text-lg font-medium">Mission</h3>
            <p className="mt-2 leading-relaxed text-muted">
              Make sustainable, locally crafted furniture easier to discover, produce, and deliver.
            </p>
          </article>
          <article className="rounded-xl border border-line/30 bg-brand-400/5 p-5 dark:bg-brand-400/10">
            <Users className="h-6 w-6 text-forest dark:text-brand-300" />
            <h3 className="mt-3 text-lg font-medium">Vision</h3>
            <p className="mt-2 leading-relaxed text-muted">
              A transparent woodcraft ecosystem where every partner can grow with confidence.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
