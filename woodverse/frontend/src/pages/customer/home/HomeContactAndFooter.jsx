import { useState } from "react";
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Send } from "lucide-react";

const FOOTER_COLUMNS = [
  ["Platform", "About", "Features", "Pricing", "Contact"],
  ["Legal", "Privacy policy", "Terms & conditions", "Cookie policy"],
];

export function ContactSection() {
  const [contactSent, setContactSent] = useState(false);

  return (
    <section id="contact" className="page-shell py-12 lg:py-16" aria-labelledby="contact-heading">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 id="contact-heading" className="text-3xl font-bold leading-tight">Let's build a better woodcraft network.</h2>
          <p className="mt-3 leading-relaxed text-muted">
            Have a partnership question, need a vendor demo, or want help with your next order? Our team is ready to help.
          </p>
          <dl className="mt-8 grid gap-3 text-sm font-medium">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-forest dark:text-brand-300 shrink-0" />
              <a href="mailto:hello@woodverse.example" className="text-muted hover:text-forest dark:text-brand-300 transition-colors">
                hello@woodverse.example
              </a>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-forest dark:text-brand-300 shrink-0" />
              <a href="tel:+94110000000" className="text-muted hover:text-forest dark:text-brand-300 transition-colors">
                +94 11 000 0000
              </a>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-forest dark:text-brand-300 shrink-0" />
              <span className="text-muted">Colombo, Sri Lanka</span>
            </div>
          </dl>
          <div className="mt-6 flex gap-3">
            <a href="https://instagram.com" aria-label="Instagram" className="grid h-9 w-9 place-items-center rounded-lg bg-line/50 text-forest dark:text-brand-300 hover:bg-brand-400/10 transition-colors">
              <Instagram className="h-5 w-5" />
            </a>
            <a href="https://facebook.com" aria-label="Facebook" className="grid h-9 w-9 place-items-center rounded-lg bg-line/50 text-forest dark:text-brand-300 hover:bg-brand-400/10 transition-colors">
              <Facebook className="h-5 w-5" />
            </a>
            <a href="https://linkedin.com" aria-label="LinkedIn" className="grid h-9 w-9 place-items-center rounded-lg bg-line/50 text-forest dark:text-brand-300 hover:bg-brand-400/10 transition-colors">
              <Linkedin className="h-5 w-5" />
            </a>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setContactSent(true);
          }}
          className="rounded-xl border border-line/30 bg-paper p-5 shadow-sm dark:bg-slate-900/50 sm:p-8"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              Name
              <input
                required
                className="h-10 rounded-md border border-line/30 bg-paper px-3 outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 dark:bg-slate-900/50 dark:border-line/20"
                placeholder="Your name"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              Email
              <input
                required
                type="email"
                className="h-10 rounded-md border border-line/30 bg-paper px-3 outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 dark:bg-slate-900/50 dark:border-line/20"
                placeholder="you@company.com"
              />
            </label>
          </div>
          <label className="mt-4 grid gap-1.5 text-sm font-medium">
            I am a
            <select className="h-10 rounded-md border border-line/30 bg-paper px-3 outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 dark:bg-slate-900/50 dark:border-line/20">
              <option>Customer</option>
              <option>Vendor</option>
              <option>Supplier</option>
              <option>Partner</option>
            </select>
          </label>
          <label className="mt-4 grid gap-1.5 text-sm font-medium">
            Message
            <textarea
              required
              rows={5}
              className="rounded-md border border-line/30 bg-paper px-3 py-2 outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 dark:bg-slate-900/50 dark:border-line/20"
              placeholder="How can we help?"
            />
          </label>
          <button
            type="submit"
            className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-400 px-5 font-medium text-slate-900 hover:bg-brand-300 transition-colors"
          >
            {contactSent ? "Message sent" : "Send message"} <Send className="h-4 w-4 shrink-0" />
          </button>
        </form>
      </div>
    </section>
  );
}

export function HomeFooter() {
  return (
    <footer className="bg-slate-950 py-10 text-brand-50" role="contentinfo">
      <div className="page-shell grid gap-8 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <img src="/assets/woodverse-logo.webp" alt="WoodVerse" className="h-8 w-8 rounded-md" />
            <strong className="text-lg">WoodVerse</strong>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-brand-300/70">
            The connected platform for customers, vendors, and suppliers in woodcraft.
          </p>
        </div>
        {FOOTER_COLUMNS.map(([title, ...links]) => (
          <div key={title}>
            <h3 className="font-medium text-forest dark:text-brand-300">{title}</h3>
            <nav className="mt-3 grid gap-2 text-sm text-brand-300/70" aria-label={title}>
              {links.map((link) => (
                <button
                  key={link}
                  onClick={() => {
                    const target = `#${link.toLowerCase().replaceAll(" ", "-")}`;
                    document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="text-left hover:text-brand-50 transition-colors"
                >
                  {link}
                </button>
              ))}
            </nav>
          </div>
        ))}
      </div>
      <div className="page-shell mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line/30 pt-6 text-xs text-brand-300/60">
        <p>© 2026 WoodVerse. All rights reserved.</p>
        <p>Made for sustainable Sri Lankan craftsmanship.</p>
      </div>
    </footer>
  );
}
