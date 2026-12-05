import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { cn } from "../../utils/cn.util";

export interface AdminNavigationItem {
  id: string;
  label: string;
  to: string;
  icon?: ReactNode;
}

export function AdminNavigation({ items, className, collapsed = false, onNavigate, tone = "default" }: { items: readonly AdminNavigationItem[]; className?: string; collapsed?: boolean; onNavigate?: () => void; tone?: "default" | "dark" }) {
  return (
    <nav aria-label="Điều hướng Admin" className={cn("grid gap-1", className)}>
      {items.map((item) => (
        <NavLink
          key={item.id}
          to={item.to}
          onClick={onNavigate}
          title={collapsed ? item.label : undefined}
          aria-label={collapsed ? item.label : undefined}
          className={({ isActive }) => cn(
            "relative flex min-h-10 items-center gap-2 rounded-[var(--admin-radius-control)] px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] motion-reduce:transition-none",
            collapsed && "justify-center px-2",
            tone === "dark"
              ? isActive ? "bg-white/10 font-semibold text-brand-yellow before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-brand-yellow" : "text-white/80 hover:bg-white/10 hover:text-brand-yellow"
              : isActive ? "bg-[var(--admin-primary-soft)] font-semibold text-[#713f12] before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-[var(--admin-primary-strong)]" : "text-[var(--admin-muted)] hover:bg-[var(--admin-secondary)] hover:text-[var(--admin-foreground)]",
          )}
        >
          {item.icon && <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center">{item.icon}</span>}
          <span className={collapsed ? "sr-only" : undefined}>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
