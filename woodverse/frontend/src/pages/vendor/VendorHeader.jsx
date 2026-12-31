import {
  Bell,
  HelpCircle,
  Search,
  Settings,
} from "lucide-react";
import { navigate } from "../../utils";

export function VendorHeader({ onAction, onNotifications, unreadCount, status }) {
  return (
    <header className="sticky top-0 z-10 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-[#d4d1ca] bg-paper/95 px-5 py-3 backdrop-blur sm:px-8 lg:px-10">
      <label className="flex h-9 w-full max-w-[520px] items-center rounded-full bg-[#eeeae4] px-4 text-[#747a76]">
        <Search className="h-5 w-5 shrink-0" />
        <input className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" placeholder="Search orders, products..." />
      </label>

      <div className="ml-auto flex min-w-0 items-center justify-end gap-2.5 sm:gap-4">
        <button onClick={onNotifications} className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-700 transition hover:bg-[#eeeae4]" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#d24b53] px-1 text-xs font-extrabold text-white">{unreadCount}</span>}
        </button>
        <span className={`hidden shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold uppercase sm:inline-flex ${status === "Connected" ? "bg-[#d9ecd8] text-forest" : "bg-[#fff0cd] text-brand-700"}`}>
          {status}
        </span>
        <button onClick={() => navigate("/vendor/settings")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition hover:bg-[#eeeae4]" aria-label="Settings"><Settings className="h-5 w-5" /></button>
        <button onClick={() => navigate("/vendor/help")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition hover:bg-[#eeeae4]" aria-label="Help"><HelpCircle className="h-5 w-5" /></button>
        <span className="hidden h-8 w-px shrink-0 bg-[#d4d1ca] sm:block" />
        <div className="hidden min-w-0 text-right sm:block">
          <strong className="block truncate leading-tight text-ink">Demo Vendor</strong>
          <span className="block text-xs font-bold uppercase tracking-wide text-muted">Master Artisan</span>
        </div>
        <button onClick={() => navigate("/vendor/profile")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-forest bg-[#d8c0a4] font-extrabold text-forest-900" aria-label="Vendor profile">DV</button>
      </div>
    </header>
  );
}

