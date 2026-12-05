import { useId, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, LogOut, Menu, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import jobFreeLogo from "../../assets/logo_light.svg";
import { cn } from "../../utils/cn.util";
import { Avatar, Dialog, DropdownMenu } from "../ui/admin-controls";
import { Button } from "../ui/button";
import { AdminNavigation } from "./AdminNavigation";
import type { AdminNavigationItem } from "./AdminNavigation";
import { AdminPage } from "./AdminPage";

export type AdminShellNavigationItem = AdminNavigationItem;

export interface AdminShellNavigationGroup {
  id: string;
  label: string;
  items: readonly AdminShellNavigationItem[];
}

export interface AdminShellAccount {
  displayName: string;
  secondaryLabel?: string;
}

export interface AdminShellProps {
  groups: readonly AdminShellNavigationGroup[];
  account: AdminShellAccount;
  breadcrumbs: readonly { label: string; to?: string }[];
  onLogout: () => void;
  logoutPending?: boolean;
  actions?: ReactNode;
  children: ReactNode;
}

export function AdminNavigationGroup({
  group,
  collapsed = false,
  onNavigate,
  tone = "default",
}: {
  group: AdminShellNavigationGroup;
  collapsed?: boolean;
  onNavigate?: () => void;
  tone?: "default" | "dark";
}) {
  const labelId = useId();
  return (
    <section aria-labelledby={collapsed ? undefined : labelId} aria-label={collapsed ? group.label : undefined} className="grid gap-1">
      {!collapsed && <h2 id={labelId} className={cn("px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wide", tone === "dark" ? "text-white/45" : "text-[var(--admin-muted)]")}>{group.label}</h2>}
      <AdminNavigation items={group.items} collapsed={collapsed} onNavigate={onNavigate} tone={tone} />
    </section>
  );
}

export function AdminSidebar({
  groups,
  collapsed = false,
  onNavigate,
  className,
}: {
  groups: readonly AdminShellNavigationGroup[];
  collapsed?: boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <aside aria-label="Thanh điều hướng Admin" className={cn("flex min-h-0 flex-col border-r border-white/10 bg-[#09090b] px-3 py-4 text-white", className)}>
      <div className={cn("flex min-h-14 items-center border-b border-white/10 px-2 pb-3", collapsed ? "justify-center" : "gap-2")}>
        {collapsed ? <span className="grid size-9 place-items-center rounded-md bg-white/10 text-xs font-black text-white" aria-label="JobFree">JF</span> : <img src={jobFreeLogo} alt="JobFree" className="h-auto w-32 max-w-full object-contain brightness-0 invert" />}
      </div>
      <nav aria-label="Điều hướng Admin" className="mt-3 flex-1 overflow-y-auto">
        {groups.map((group) => <AdminNavigationGroup key={group.id} group={group} collapsed={collapsed} onNavigate={onNavigate} tone="dark" />)}
      </nav>
    </aside>
  );
}

export function AdminBreadcrumb({ items }: { items: readonly { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Đường dẫn" className="min-w-0">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-[var(--admin-muted)]">
        {items.map((item, index) => <li key={`${item.label}-${index}`} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden="true">/</span>}
          {item.to && index < items.length - 1 ? <NavLink className="rounded-sm hover:text-[var(--admin-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)]" to={item.to}>{item.label}</NavLink> : <span aria-current={index === items.length - 1 ? "page" : undefined} className={cn(index === items.length - 1 && "font-semibold text-[var(--admin-foreground)]")}>{item.label}</span>}
        </li>)}
      </ol>
    </nav>
  );
}

export function AdminAccountMenu({ account, onLogout, pending = false }: { account: AdminShellAccount; onLogout: () => void; pending?: boolean }) {
  const initials = account.displayName.trim().slice(0, 1).toLocaleUpperCase("vi-VN") || "?";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" aria-label={`Tài khoản ${account.displayName}`} className="h-auto min-h-10 max-w-56 justify-start gap-2 px-2">
        <Avatar.Root><Avatar.Fallback aria-hidden="true" className="bg-[var(--admin-primary-soft)] text-[#713f12]">{initials}</Avatar.Fallback></Avatar.Root>
        <span className="hidden min-w-0 text-left sm:block"><span className="block truncate text-sm font-semibold">{account.displayName}</span>{account.secondaryLabel && <span className="block truncate text-xs text-[var(--admin-muted)]">{account.secondaryLabel}</span>}</span>
        <ChevronDown aria-hidden="true" size={15} className="hidden text-[var(--admin-muted)] sm:block" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" sideOffset={6}>
        <DropdownMenu.Item asChild disabled={pending}><Button variant="ghost" className="w-full justify-start" aria-busy={pending} onClick={onLogout}><LogOut aria-hidden="true" size={16} />{pending ? "Đang đăng xuất…" : "Đăng xuất"}</Button></DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

export function AdminHeader({
  groups,
  account,
  breadcrumbs,
  onLogout,
  logoutPending = false,
  actions,
  collapsed,
  onCollapsedChange,
}: {
  groups: readonly AdminShellNavigationGroup[];
  account: AdminShellAccount;
  breadcrumbs: readonly { label: string; to?: string }[];
  onLogout: () => void;
  logoutPending?: boolean;
  actions?: ReactNode;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 sm:px-6">
      <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"} aria-expanded={!collapsed} onClick={() => onCollapsedChange(!collapsed)}>{collapsed ? <ChevronRight aria-hidden="true" size={18} /> : <ChevronLeft aria-hidden="true" size={18} />}</Button>
      <AdminMobileNavigation groups={groups} />
      <AdminBreadcrumb items={breadcrumbs} />
      {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
      <div className={cn(!actions && "ml-auto")}><AdminAccountMenu account={account} onLogout={onLogout} pending={logoutPending} /></div>
    </header>
  );
}

export function AdminShell({
  groups,
  account,
  breadcrumbs,
  onLogout,
  logoutPending,
  actions,
  children,
}: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <AdminPage className="min-h-dvh">
      <div className="grid min-h-dvh lg:grid-cols-[var(--admin-sidebar-width)_minmax(0,1fr)]" style={{ "--admin-sidebar-width": collapsed ? "4.25rem" : "16rem" } as CSSProperties}>
        <div className="hidden lg:block"><AdminSidebar groups={groups} collapsed={collapsed} className="sticky top-0 h-dvh" /></div>
        <div className="min-w-0">
          <AdminHeader groups={groups} account={account} breadcrumbs={breadcrumbs} onLogout={onLogout} logoutPending={logoutPending} collapsed={collapsed} onCollapsedChange={setCollapsed} actions={actions} />
          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </AdminPage>
  );
}

function AdminMobileNavigation({ groups }: { groups: readonly AdminShellNavigationGroup[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <>
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Mở điều hướng" aria-haspopup="dialog" aria-controls={id}><Menu aria-hidden="true" size={20} /></Button></Dialog.Trigger>
      <Dialog.Content id={id} aria-label="Điều hướng Admin" className="inset-y-0 left-0 right-auto top-0 h-dvh max-h-dvh w-[min(20rem,88vw)] max-w-none translate-x-0 translate-y-0 rounded-none border-y-0 border-l-0 border-white/10 bg-[#09090b] p-0 text-white">
        <div className="flex h-full flex-col"><div className="flex min-h-14 items-center justify-between border-b border-white/10 px-4"><Dialog.Title className="font-semibold text-white">Điều hướng</Dialog.Title><Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Đóng điều hướng" className="text-white hover:bg-white/10 hover:text-brand-yellow"><X aria-hidden="true" size={18} /></Button></Dialog.Close></div><AdminSidebar groups={groups} onNavigate={() => setOpen(false)} className="min-h-0 flex-1 border-r-0" /></div>
      </Dialog.Content>
    </Dialog.Root>
  </>;
}
