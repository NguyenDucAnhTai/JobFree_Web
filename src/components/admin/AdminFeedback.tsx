import { useId } from "react";
import type { ReactNode } from "react";
import { cn } from "../../utils/cn.util";
import { Button } from "../ui/button";
import { AdminAsyncState } from "./AdminAsyncState";
import { formatAdminDateTime } from "./admin-formatters";

export function AdminSkeleton({ className, label = "Đang tải" }: { className?: string; label?: string }) {
  return <span role="status" aria-label={label} className={cn("block animate-pulse rounded bg-[var(--admin-secondary)] motion-reduce:animate-none", className)} />;
}

export function AdminTableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return <div role="status" aria-label="Đang tải bảng" className="overflow-hidden rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)]">
    <div className="grid gap-3 border-b border-[var(--admin-border)] p-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, columns)}, minmax(7rem, 1fr))` }}>{Array.from({ length: Math.max(1, columns) }, (_, index) => <AdminSkeleton key={index} className="h-4" />)}</div>
    {Array.from({ length: Math.max(1, rows) }, (_, row) => <div key={row} className="grid gap-3 border-b border-[var(--admin-border)] p-3 last:border-0" style={{ gridTemplateColumns: `repeat(${Math.max(1, columns)}, minmax(7rem, 1fr))` }}>{Array.from({ length: Math.max(1, columns) }, (_, column) => <AdminSkeleton key={column} className="h-5" />)}</div>)}
    <span className="sr-only">Đang tải dữ liệu</span>
  </div>;
}

export function AdminCardSkeleton() {
  return <div role="status" aria-label="Đang tải thẻ" className="grid gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4"><AdminSkeleton className="h-4 w-28" /><AdminSkeleton className="h-7 w-40" /><span className="sr-only">Đang tải</span></div>;
}

export function AdminDashboardSkeleton() {
  return <div role="status" aria-label="Đang tải trang tổng quan" className="space-y-6"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((item) => <AdminCardSkeleton key={item} />)}</div><AdminTableSkeleton /></div>;
}

export function AdminKpiCard({
  label,
  value,
  state = "ready",
  description,
  onRetry,
}: {
  label: string;
  value?: ReactNode;
  state?: "ready" | "loading" | "missing" | "error" | "unavailable" | "stale" | "partial" | "forbidden";
  description?: string;
  onRetry?: () => void;
}) {
  return <section aria-label={label} className="grid min-h-28 content-start gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
    <h2 className="text-sm font-medium text-[var(--admin-muted)]">{label}</h2>
    {state === "loading" ? <AdminSkeleton className="h-8 w-32" /> : <p className="text-[30px] font-semibold leading-9 tabular-nums">{state === "ready" || state === "stale" || state === "partial" ? value ?? "—" : state === "missing" ? "Chưa có dữ liệu" : state === "error" ? "Không thể tải" : state === "forbidden" ? "Không có quyền truy cập" : "Không khả dụng"}</p>}
    {(state === "stale" || state === "partial") && <p role="status" className="text-xs font-medium text-[var(--admin-warning)]">{state === "stale" ? "Dữ liệu có thể đã cũ." : "Dữ liệu chưa đầy đủ."}</p>}
    {state === "error" && onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Thử tải lại {label}</Button>}
    {description && <p className="text-xs text-[var(--admin-muted)]">{description}</p>}
  </section>;
}

export function AdminChartContainer({
  title,
  description,
  actions,
  state = "ready",
  children,
  accessibleSummary,
  onRetry,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  state?: "ready" | "loading" | "background-refresh" | "empty" | "no-results" | "error" | "stale" | "partial" | "unavailable" | "forbidden" | "authentication-required" | "not-found" | "conflict";
  children?: ReactNode;
  accessibleSummary?: ReactNode;
  onRetry?: () => void;
}) {
  const titleId = useId();
  return <section className="space-y-4 border-b border-[var(--admin-border)] pb-5" aria-labelledby={titleId}>
    <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><h2 id={titleId} className="text-lg font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-[var(--admin-muted)]">{description}</p>}</div>{actions}</header>
    {state === "loading" ? <div className="grid min-h-56 content-start gap-3" aria-label="Đang tải biểu đồ"><AdminSkeleton className="h-56 w-full" /></div> : state === "error" ? <div role="alert" className="grid justify-items-start gap-2 py-6"><h3 className="font-semibold">Không thể tải biểu đồ</h3><p className="text-sm text-[var(--admin-muted)]">Dữ liệu chưa được xác nhận.</p>{onRetry && <Button variant="outline" onClick={onRetry}>Thử lại</Button>}</div> : state === "stale" || state === "partial" ? <div className="space-y-3"><p role="status" className="text-sm font-medium text-[var(--admin-warning)]">{state === "stale" ? "Dữ liệu biểu đồ có thể đã cũ." : "Biểu đồ chỉ có một phần dữ liệu."}</p><div className="min-w-0">{children}{accessibleSummary && <div className="sr-only">{accessibleSummary}</div>}</div></div> : state === "ready" || state === "background-refresh" ? <div className="min-w-0 space-y-2">{state === "background-refresh" && <p role="status" className="text-xs font-medium text-[var(--admin-muted)]">Đang làm mới · đang hiển thị dữ liệu đã tải trước đó.</p>}{children}{accessibleSummary && <div className="sr-only">{accessibleSummary}</div>}</div> : <AdminAsyncState kind={state === "empty" || state === "no-results" || state === "forbidden" || state === "authentication-required" || state === "not-found" || state === "conflict" ? state : state === "unavailable" ? "service-unavailable" : "unsupported"} onRetry={state === "unavailable" ? onRetry : undefined} />}
  </section>;
}

export function AdminDetailSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="space-y-3 border-b border-[var(--admin-border)] pb-5"><header><h2 className="text-lg font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-[var(--admin-muted)]">{description}</p>}</header>{children}</section>;
}

export function AdminKeyValueList({ items }: { items: readonly { label: string; value: ReactNode }[] }) {
  return <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(10rem,0.6fr)_minmax(0,1fr)]">{items.map((item) => <div key={item.label} className="contents"><dt className="text-sm text-[var(--admin-muted)]">{item.label}</dt><dd className="min-w-0 text-sm">{item.value}</dd></div>)}</dl>;
}

export function AdminFreshnessIndicator({
  state,
  computedAt,
  watermark,
}: {
  state: "fresh" | "stale" | "partial" | "unknown";
  computedAt?: string | null;
  watermark?: string | null;
}) {
  const label = { fresh: "Mới cập nhật", stale: "Dữ liệu cũ", partial: "Dữ liệu chưa đầy đủ", unknown: "Độ mới chưa xác định" }[state];
  return <div role="status" className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--admin-muted)]"><span>{label}</span>{computedAt && <time dateTime={computedAt}>Tính lúc {formatAdminDateTime(computedAt)}</time>}{watermark && <span>Nguồn đến {watermark}</span>}</div>;
}

