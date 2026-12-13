import { useState } from "react";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { navigate } from "../../../utils";
import { SectionHeading } from "../../../components/LayoutParts";

const PREVIEW_IMAGES = [
  ["/assets/home-hero.webp", "Customer marketplace", "Browse verified products and place orders."],
  ["/assets/furniture-hero.webp", "Vendor workspace", "Manage production, stock, and customer orders."],
  ["/assets/material-teak-log.webp", "Supplier network", "Keep material availability connected to production."],
];

const PRICING_PLANS = [
  ["Free", "LKR 0", "For exploring WoodVerse", ["Customer marketplace", "Order tracking", "Basic support"], false],
  ["Pro", "LKR 9,900/mo", "For growing vendors and suppliers", ["Everything in Free", "Production tracking", "Document verification", "Real-time collaboration"], true],
  ["Enterprise", "Custom", "For multi-site operations", ["Everything in Pro", "Advanced analytics", "Priority support", "Custom workflows"], false],
];

const FAQS = [
  ["What is WoodVerse?", "WoodVerse is a connected platform for customers, furniture vendors, and material suppliers. Customers shop and track orders, vendors manage fulfillment and production, and suppliers support the material flow."],
  ["Can vendors manufacture out-of-stock products?", "Yes. When an order needs manufacturing, the vendor reviews and approves it before a production work order is created and tracked."],
  ["How are vendors and suppliers verified?", "They submit business and compliance documents. Admin reviews the application and either approves it or requests corrections before portal access is granted."],
  ["Can I track my order?", "Customers can follow order status, vendor approval, production tracking, shipment progress, and delivery from the customer workflow."],
  ["Which plans are available?", "The public marketplace is available to customers. Vendors and suppliers can start with the Starter plan and scale into Pro or Enterprise operations."],
];

export function PlatformPreviewSection() {
  const [activePreview, setActivePreview] = useState(0);

  return (
    <section id="preview" className="page-shell py-12" aria-labelledby="preview-heading">
      <SectionHeading
        id="preview-heading"
        title="See the platform in action"
        subtitle="Purpose-built screens for every part of the woodcraft workflow."
      />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_.85fr]">
        <div className="relative overflow-hidden rounded-xl border border-line/30 bg-slate-950 p-3 shadow-lg dark:border-line/20">
          <img
            src={PREVIEW_IMAGES[activePreview][0]}
            alt={PREVIEW_IMAGES[activePreview][1]}
            className="h-[360px] w-full rounded-lg object-cover"
          />
        </div>
        <div className="grid gap-3">
          {PREVIEW_IMAGES.map(([image, title, detail], index) => (
            <button
              key={title}
              onClick={() => setActivePreview(index)}
              className={`grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3 rounded-lg p-3 text-left transition-colors ${
                activePreview === index
                  ? "bg-brand-400/10 dark:bg-brand-400/20"
                  : "hover:bg-line/50 dark:hover:bg-line/30"
              }`}
              aria-current={activePreview === index ? "true" : "false"}
            >
              <img src={image} alt="" className="h-14 w-14 rounded-md object-cover" />
              <div>
                <strong className="block font-medium">{title}</strong>
                <small className="mt-0.5 block leading-relaxed text-sm text-muted">{detail}</small>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PricingSection() {
  return (
    <section id="pricing" className="page-shell py-12" aria-labelledby="pricing-heading">
      <SectionHeading
        id="pricing-heading"
        title="Plans that grow with your operation"
        subtitle="Start with the tools you need today and scale when you are ready."
      />
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {PRICING_PLANS.map(([name, price, detail, points, featured]) => (
          <article
            key={name}
            className={`relative rounded-xl border p-5 shadow-sm ${
              featured ? "border-brand-400 bg-brand-400/5 shadow-md" : "border-line/30 bg-paper dark:bg-slate-900/50"
            }`}
          >
            {featured && (
              <span className="absolute -top-2 left-4 rounded-full bg-brand-400 px-2 py-0.5 text-[10px] font-medium text-slate-900">
                Recommended
              </span>
            )}
            <h3 className="text-lg font-medium">{name}</h3>
            <p className="mt-1 text-sm text-muted">{detail}</p>
            <p className="mt-3 text-2xl font-medium tabular-nums">{price}</p>
            <ul className="mt-4 grid gap-2" role="list">
              {points.map((point) => (
                <li key={point} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-forest dark:text-brand-300" />
                  {point}
                </li>
              ))}
            </ul>
            <button
              onClick={() => navigate("/login")}
              className={
                featured
                  ? "mt-6 w-full h-10 rounded-md bg-brand-400 text-slate-900 hover:bg-brand-300 font-medium transition-colors"
                  : "mt-6 w-full h-10 rounded-md border border-brand-400 text-forest dark:text-brand-300 hover:bg-brand-400 hover:text-slate-900 font-medium transition-colors"
              }
            >
              {name === "Enterprise" ? "Contact sales" : "Get started"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export function FaqSection() {
  const [openFaq, setOpenFaq] = useState(-1);

  return (
    <section id="faq" className="page-shell py-12 bg-brand-400/5 dark:bg-brand-400/10" aria-labelledby="faq-heading">
      <div className="page-shell grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 id="faq-heading" className="text-3xl font-bold leading-tight">Questions, answered clearly.</h2>
          <p className="mt-3 leading-relaxed text-muted">
            Still curious about how the connected workflow works? We keep the answers practical.
          </p>
        </div>
        <div className="grid gap-2">
          {FAQS.map(([question, answer], index) => (
            <article key={question} className="rounded-lg border border-line/30 bg-paper dark:bg-slate-900/50">
              <button
                onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                className="flex min-h-12 w-full items-center justify-between gap-4 px-5 text-left font-medium"
                aria-expanded={openFaq === index}
              >
                {question}
                <ChevronRight
                  className={`h-5 w-5 shrink-0 transition-transform text-muted ${openFaq === index ? "rotate-90" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {openFaq === index && (
                <p className="border-t border-line/30 px-5 py-4 text-sm leading-relaxed text-muted">{answer}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
