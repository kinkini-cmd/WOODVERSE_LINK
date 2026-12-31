import { Bell, HelpCircle, LogOut, Menu, Search, Settings, Users, X } from "lucide-react";
import { signOut } from "../../../utils";
import { adminNavItems } from "../seed.js";

export function AdminHeader({
  query,
  onQueryChange,
  notificationCount,
  onOpenNotifications,
  onOpenSection,
  mobileNavOpen,
  onToggleMobileNav,
}) {
  return (
    <header className="sticky top-0 z-20 grid min-h-20 gap-3 border-b border-slate-200 bg-white px-5 py-3 backdrop-blur lg:grid-cols-[260px_minmax(0,1fr)_auto] lg:items-center">
      <div className="flex items-center gap-3">
        <span
          className="h-9 w-9 shrink-0 rounded-lg bg-white bg-no-repeat"
          style={{
            backgroundImage: "url('/assets/admin-vendor-logo.webp')",
            backgroundSize: "500% auto",
            backgroundPosition: "25% 35%",
          }}
          aria-hidden="true"
        />
        <strong className="text-lg text-slate-900">WoodVerse Admin</strong>
        <button
          onClick={onToggleMobileNav}
          className="ml-auto grid h-10 w-10 place-items-center rounded-lg text-slate-800 hover:bg-slate-100 lg:hidden"
          aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileNavOpen}
          aria-controls="admin-mobile-navigation"
        >
          {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <label className="flex min-h-11 max-w-[520px] items-center rounded-full bg-slate-100 px-4 text-slate-600">
        <Search className="h-5 w-5 shrink-0" />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-600"
          placeholder="Search operations..."
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          onClick={onOpenNotifications}
          className="relative grid h-9 w-9 place-items-center rounded-full text-slate-600 transition-colors hover:bg-slate-100"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
            {notificationCount}
          </span>
        </button>
        <button
          onClick={() => onOpenSection("System Settings")}
          className="grid h-9 w-9 place-items-center rounded-full text-slate-600 transition-colors hover:bg-slate-100"
          aria-label="Settings"
        >
          <Settings className="h-5 w-5" />
        </button>
        <button
          onClick={() => onOpenSection("Admin Profile")}
          className="flex min-h-12 items-center gap-3 rounded-full border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800"
        >
          Admin
          <span className="grid h-9 w-9 place-items-center rounded-full bg-forest-50 text-forest">
            <Users className="h-5 w-5" />
          </span>
        </button>
      </div>
    </header>
  );
}

export function AdminMobileNav({ activeNav, onOpenSection, onOpenSupport }) {
  return (
    <nav
      id="admin-mobile-navigation"
      aria-label="Admin navigation"
      className="sticky top-[176px] z-10 grid grid-cols-2 gap-2 border-b border-slate-200 bg-white p-4 shadow-md lg:hidden"
    >
      {adminNavItems.map(([Icon, label]) => (
        <button
          key={label}
          onClick={() => onOpenSection(label)}
          aria-current={activeNav === label ? "page" : undefined}
          className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold ${
            activeNav === label ? "bg-forest text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {label}
        </button>
      ))}
      <button
        onClick={onOpenSupport}
        className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-slate-600 hover:bg-slate-100"
      >
        <HelpCircle className="h-4 w-4" />
        Help Center
      </button>
      <button
        onClick={signOut}
        className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </nav>
  );
}

export function AdminSidebar({ activeNav, onOpenSection, onOpenSupport }) {
  return (
    <aside className="hidden content-between border-r border-slate-200 bg-white px-4 py-8 lg:grid lg:min-h-[calc(100vh-80px)]">
      <div>
        <div className="mb-8 px-2">
          <h1 className="text-2xl font-bold text-slate-900">WoodVerse ERP</h1>
          <p className="text-sm font-medium text-slate-600">Enterprise Console</p>
        </div>
        <nav className="grid gap-2">
          {adminNavItems.map(([Icon, label]) => (
            <button
              key={label}
              onClick={() => onOpenSection(label)}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-4 text-left text-sm font-medium transition-colors ${
                activeNav === label ? "bg-forest text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </nav>
      </div>
      <div className="grid gap-2 border-t border-slate-200 pt-5">
        <button
          onClick={onOpenSupport}
          className="flex min-h-11 items-center gap-3 rounded-xl px-4 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
        >
          <HelpCircle className="h-5 w-5" />
          Help Center
        </button>
        <button
          onClick={signOut}
          className="flex min-h-11 items-center gap-3 rounded-md px-4 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors dark:hover:bg-red-950/20"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </aside>
  );
}
