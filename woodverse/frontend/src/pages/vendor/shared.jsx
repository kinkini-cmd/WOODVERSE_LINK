import {
  X,
} from "lucide-react";

export function ModalShell({ title, subtitle, children, onClose, size = "normal" }) {
  const sizeClass = size === "large" ? "max-w-5xl" : "max-w-xl";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#202621]/45 px-4 py-8">
      <section className={`max-h-[90vh] w-full overflow-hidden rounded-xl bg-white shadow-2xl ${sizeClass}`}>
        <div className="flex items-start justify-between gap-4 border-b border-[#d9d5cd] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-xl font-semibold text-ink">{title}</h2>
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f3eee6] text-slate-700 transition hover:bg-[#e3ddd2]" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function SettingsInput({ label, value, onChange, type = "text" }) {
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-9 rounded-lg border border-line bg-white px-3 font-semibold outline-none transition focus:border-forest"
      />
    </label>
  );
}

export function SettingsSelect({ label, value, options, onChange, icon: Icon }) {
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      <span className="flex min-h-11 items-center rounded-lg border border-line bg-white px-3 focus-within:border-forest">
        {Icon && <Icon className="mr-2 h-4 w-4 text-muted" />}
        <select value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0 flex-1 bg-transparent font-semibold outline-none">
          {options.map((option) => <option key={option}>{option}</option>)}
        </select>
      </span>
    </label>
  );
}

export function OrderInfo({ label, value }) {
  return (
    <div>
      <span className="text-xs font-extrabold uppercase tracking-wide text-muted">{label}</span>
      <strong className="mt-1 block text-ink">{value}</strong>
    </div>
  );
}

