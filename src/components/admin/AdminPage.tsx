import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../utils/cn.util";
import "./admin-console-theme.css";

export function AdminPage({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-admin-console
      className={cn("min-h-full bg-[var(--admin-background)] text-[var(--admin-foreground)]", className)}
      {...props}
    />
  );
}

export function AdminPageContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-[var(--admin-content-max-width)] space-y-6 p-5 sm:p-6 lg:p-8", className)} {...props} />;
}

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-[var(--admin-border)] pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[28px] font-semibold leading-9 tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm leading-5 text-[var(--admin-muted)]">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function AdminSectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold leading-7 tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-sm leading-5 text-[var(--admin-muted)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminSection({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("space-y-4", className)} {...props} />;
}
