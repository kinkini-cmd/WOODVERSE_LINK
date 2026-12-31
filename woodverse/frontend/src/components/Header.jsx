import { useEffect, useState } from "react";
import { Bell, Bot, Heart, LogOut, Moon, Search, ShoppingCart, Sun, UserRound } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { Button } from "./ui/Button";
import { NavItem } from "./ui/NavItem";
import { apiRequest, navigate } from "../utils";

export const headerLinks = [
  ["Shop", "/shop"],
  ["Furniture", "/furniture"],
  ["Wooden gifts", "/wooden-gifts"],
  ["Features", "/features"],
];

export function Header({ path, theme, onToggleTheme, cartCount, isLoggedIn, role, onLogout, showChatLink = false }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    if (!isLoggedIn || role !== "customer") {
      setUnreadNotifications(0);
      return undefined;
    }
    let cancelled = false;
    const loadUnreadCount = () => apiRequest("/api/notifications/me")
      .then((result) => {
        if (cancelled) return;
        setUnreadNotifications(Number(result?.unreadCount || 0));
        setNotifications(Array.isArray(result?.notifications) ? result.notifications : []);
      })
      .catch(() => {});
    loadUnreadCount();
    const timer = window.setInterval(loadUnreadCount, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isLoggedIn, role]);

  const handleSearch = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      navigate(`/shop?q=${encodeURIComponent(query)}`);
    } else {
      navigate("/shop");
    }
  };

  return (
    <header className="sticky top-0 z-30 grid min-h-14 grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur dark:border-white/10 dark:bg-forest-950/95 sm:px-6 lg:gap-5 lg:px-8 xl:gap-8 xl:px-12 max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:gap-x-5">
      <a href="/" onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); navigate("/"); } }} className="min-w-0 text-left text-action dark:text-brand-100">
        <BrandLogo imageClassName="h-8 w-8" textClassName="text-\[15px\] text-action dark:text-brand-100" />
      </a>

      <nav className="flex items-center justify-center gap-4 justify-self-center whitespace-nowrap max-lg:order-3 max-lg:col-span-2 max-lg:w-full max-lg:justify-start max-lg:overflow-x-auto max-sm:gap-3">
        {headerLinks.map(([label, href]) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <NavItem key={href} href={href} active={active} onClick={() => navigate(href)}>
              {label}
            </NavItem>
          );
        })}
        {showChatLink && (
          <button type="button" onClick={() => navigate("/chatbot")} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-brand-100 hover:text-action dark:text-stone-300 dark:hover:bg-white/5 dark:hover:text-brand-100 sm:hidden" aria-label="Open chat assistant">
            <Bot className="h-5 w-5" />
          </button>
        )}
      </nav>

      <form id="header-search" onSubmit={handleSearch} className={`${searchOpen ? "max-lg:mb-3" : "max-lg:hidden"} flex h-9 w-full max-w-md min-w-0 items-center justify-self-end rounded-full border border-line bg-paper px-3 text-muted focus-within:border-action focus-within:ring-2 focus-within:ring-action/25 dark:border-slate-700 dark:bg-forest-950 max-lg:order-4 max-lg:col-span-2 max-lg:max-w-none`}>
        <button type="submit" aria-label="Search" className="grid place-items-center text-muted hover:text-action dark:hover:text-brand-100">
          <Search className="h-5 w-5 shrink-0" />
        </button>
        <input
          type="search"
          aria-label="Search timber, furniture, or vendors"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="min-w-0 flex-1 bg-transparent px-3 text-ink outline-none dark:text-brand-100 placeholder:text-muted"
          placeholder="Search timber, furniture, or vendors..."
        />
      </form>

      <div className="flex items-center gap-3 max-sm:gap-1.5">
        <button type="button" onClick={() => setSearchOpen((open) => !open)} className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-brand-100 hover:text-action dark:text-stone-300 dark:hover:bg-white/5 dark:hover:text-brand-100 lg:hidden" aria-label={searchOpen ? "Close search" : "Open search"} aria-expanded={searchOpen} aria-controls="header-search">
          <Search className="h-5 w-5" />
        </button>
        {isLoggedIn && (
          <Button variant="ghost" size="sm" onClick={onLogout} className="px-2 max-sm:hidden" aria-label="Log out" title="Log out">
            <LogOut className="h-4 w-4 2xl:hidden" />
            <span className="hidden 2xl:inline">Log out</span>
          </Button>
        )}
        {isLoggedIn && role === "customer" && (
          <div className="relative">
            <button onClick={() => setNotificationsOpen((open) => !open)} className="relative grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-brand-100 hover:text-action dark:text-stone-300 dark:hover:bg-white/5 dark:hover:text-brand-100" aria-label={unreadNotifications ? `Restock notifications, ${unreadNotifications} unread` : "Restock notifications"} aria-expanded={notificationsOpen}>
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-xs font-bold text-white">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span>}
            </button>
            {notificationsOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-stone-100">
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <p className="font-bold">Restock updates</p>
                  <button onClick={() => { setNotificationsOpen(false); navigate("/profile"); }} className="text-xs font-semibold text-forest underline dark:text-emerald-200">View all</button>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.filter((item) => item.category === "product_restock").slice(0, 5).map((item) => (
                    <button key={item.id} onClick={async () => {
                      if (!item.read_at) {
                        try { await apiRequest(`/api/notifications/me/${encodeURIComponent(item.id)}/read`, { method: "PATCH" }); } catch {}
                      }
                      setNotificationsOpen(false);
                      navigate(item.href || "/profile");
                    }} className="block w-full rounded-lg px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-white/5">
                      <span className="flex items-center gap-2 text-sm font-bold"><span className={`h-2 w-2 rounded-full ${item.read_at ? "bg-slate-300 dark:bg-slate-600" : "bg-emerald-500"}`} />{item.title}</span>
                      <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-stone-300">{item.message}</span>
                    </button>
                  ))}
                  {!notifications.some((item) => item.category === "product_restock") && <p className="px-3 py-4 text-sm text-slate-500 dark:text-stone-400">No restock updates yet. We’ll let you know when a waitlisted item is available.</p>}
                </div>
              </div>
            )}
          </div>
        )}
        <a href={isLoggedIn ? "/profile" : "/login"} onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); navigate(isLoggedIn ? "/profile" : "/login"); } }} className="grid h-9 w-9 place-items-center text-muted hover:text-action dark:text-stone-300 dark:hover:text-brand-100 max-sm:hidden" aria-label="Wishlist">
          <Heart className="h-5 w-5" />
        </a>
        <a href="/cart" onClick={(event) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); navigate("/cart"); } }} className="relative grid h-9 w-9 place-items-center text-muted hover:text-action dark:text-stone-300 dark:hover:text-brand-100" aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}>
          <ShoppingCart className="h-5 w-5" />
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-wood px-1 text-xs font-extrabold leading-none text-slate-900">
            {cartCount}
          </span>
        </a>
        <Button
          variant="secondary"
          size="sm"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="min-w-9 rounded-full px-2 text-action dark:text-brand-100 2xl:min-w-20"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span className="hidden 2xl:inline">{theme === "dark" ? "Light" : "Dark"}</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate(isLoggedIn ? "/profile" : "/login")}
          aria-label={isLoggedIn ? "Open profile" : "Sign in"}
          className="min-w-9 rounded-full px-2 xl:min-w-24 xl:px-3"
        >
          <UserRound className="h-5 w-5 shrink-0" />
          <span className="hidden xl:inline">{isLoggedIn ? "Account" : "Sign in"}</span>
        </Button>
      </div>
    </header>
  );
}
