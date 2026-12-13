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
    <header className="sticky top-0 z-20 grid min-h-20 gap-3 border-b border-[#E2E8F0] bg-white px-5 py-3 backdrop-blur lg:grid-cols-[260px_minmax(0,1fr)_auto] lg:items-center">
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
        <strong className="text-lg text-[#0F172A]">WoodVerse Admin</strong>
        <button
          onClick={onToggleMobileNav}
          className="ml-auto grid h-10 w-10 place-items-center rounded-lg text-[#1E293B] hover:bg-[#F1F5F9] lg:hidden"
          aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileNavOpen}
          aria-controls="admin-mobile-navigation"
        >
          {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <label className="flex min-h-11 max-w-[520px] items-center rounded-full bg-[#F1F5F9] px-4 text-[#475569]">
        <Search className="h-5 w-5 shrink-0" />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm font-medium text-[#0F172A] outline-none placeholder:text-[#475569]"
          placeholder="Search operations..."
        />
      </label>

      <div className="flex items-center gap-3">
        <button
          onClick={onOpenNotifications}
          className="relative grid h-9 w-9 place-items-center rounded-full text-[#475569] transition-colors hover:bg-[#F1F5F9]"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {notificationCount}
          </span>
        </button>
        <button
          onClick={() => onOpenSection("System Settings")}
          className="grid h-9 w-9 place-items-center rounded-full text-[#475569] transition-colors hover:bg-[#F1F5F9]"
          aria-label="Settings"
        >
          <Settings className="h-5 w-5" />
        </button>
        <button
          onClick={() => onOpenSection("Admin Profile")}
          className="flex min-h-12 items-center gap-3 rounded-full border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#1E293B]"
        >
          Admin
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#EFF6FF] text-[#1E3A8A]">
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
      className="sticky top-[176px] z-10 grid grid-cols-2 gap-2 border-b border-[#E2E8F0] bg-white p-4 shadow-md lg:hidden"
    >
      {adminNavItems.map(([Icon, label]) => (
        <button
          key={label}
          onClick={() => onOpenSection(label)}
          aria-current={activeNav === label ? "page" : undefined}
          className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold ${
            activeNav === label ? "bg-[#1E3A8A] text-white" : "text-[#475569] hover:bg-[#F1F5F9]"
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {label}
        </button>
      ))}
      <button
        onClick={onOpenSupport}
        className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9]"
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
    <aside className="hidden content-between border-r border-[#E2E8F0] bg-white px-4 py-8 lg:grid lg:min-h-[calc(100vh-80px)]">
      <div>
        <div className="mb-8 px-2">
          <h1 className="text-2xl font-bold text-[#0F172A]">WoodVerse ERP</h1>
          <p className="text-sm font-medium text-[#475569]">Enterprise Console</p>
        </div>
        <nav className="grid gap-2">
          {adminNavItems.map(([Icon, label]) => (
            <button
              key={label}
              onClick={() => onOpenSection(label)}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-4 text-left text-sm font-medium transition-colors ${
                activeNav === label ? "bg-[#1E3A8A] text-white" : "text-[#475569] hover:bg-[#F1F5F9]"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </nav>
      </div>
      <div className="grid gap-2 border-t border-[#E2E8F0] pt-5">
        <button
          onClick={onOpenSupport}
          className="flex min-h-11 items-center gap-3 rounded-xl px-4 text-sm font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9]"
        >
          <HelpCircle className="h-5 w-5" />
          Help Center
        </button>
        <button
          onClick={signOut}
          className="flex min-h-11 items-center gap-3 rounded-md px-4 text-sm font-medium text-red-500 hover:bg-red-50 transition-colors dark:hover:bg-red-950/20"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </aside>
  );
}
