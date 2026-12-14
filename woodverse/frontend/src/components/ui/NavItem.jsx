const tones = {
  storefront: {
    base: "relative py-3 text-[15px]",
    active: "text-action after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:bg-action dark:text-brand-100 dark:after:bg-brand-100",
    idle: "text-muted hover:text-action dark:text-stone-300 dark:hover:text-brand-100",
  },
  portal: {
    base: "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-bold transition",
    active: "bg-brand-100 text-action",
    idle: "text-muted hover:bg-brand-100 hover:text-action",
  },
};

export function NavItem({ active = false, tone = "storefront", className = "", children, href, onClick, ...props }) {
  const style = tones[tone] || tones.storefront;
  return (
    <a
      href={href}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onClick?.(event);
      }}
      className={`${style.base} ${active ? style.active : style.idle} ${className}`}
      aria-current={active ? "page" : undefined}
      {...props}
    >
      {children}
    </a>
  );
}
