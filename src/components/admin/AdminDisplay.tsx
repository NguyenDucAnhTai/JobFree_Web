import type { ReactNode } from "react";
import { formatAdminDate, formatAdminDateTime, formatAdminMoney } from "./admin-formatters";

export function AdminMoneyDisplay({ value, className }: { value: unknown; className?: string }) {
  const formatted = formatAdminMoney(value);
  return (
    <span className={`${formatted.kind === "invalid" ? "text-[var(--admin-danger-foreground)]" : ""} tabular-nums ${className ?? ""}`}>
      {formatted.text}
    </span>
  );
}

export function AdminDateTimeDisplay({ value }: { value: string | null | undefined }) {
  return <time dateTime={value ?? undefined}>{formatAdminDateTime(value)}</time>;
}

export function AdminDateDisplay({ value }: { value: string | null | undefined }) {
  return <time dateTime={value ?? undefined}>{formatAdminDate(value)}</time>;
}

export function AdminStatusBadge({
  state,
  label,
  tone,
}: {
  state: string;
  label: string;
  tone: "success" | "warning" | "danger" | "info" | "neutral" | "unknown";
}) {
  const tones = {
    success: "bg-[var(--admin-success-background)] text-[var(--admin-success)]",
    warning: "bg-[var(--admin-warning-background)] text-[var(--admin-warning)]",
    danger: "bg-[var(--admin-danger)] text-[var(--admin-danger-foreground)]",
    info: "bg-[var(--admin-info-background)] text-[var(--admin-info)]",
    neutral: "bg-[var(--admin-secondary)] text-[var(--admin-foreground)]",
    unknown: "border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-muted)]",
  } as const;
  return (
    <span className={`inline-flex items-center rounded px-2 py-1 text-xs font-medium ${tones[tone]}`} aria-label={tone === "unknown" ? `Trạng thái chưa ánh xạ: ${state}` : label}>
      {tone === "unknown" ? `Chưa ánh xạ · ${state}` : label}
    </span>
  );
}

export function AdminIdentifier({ children }: { children: ReactNode }) {
  return <code className="break-all text-xs text-[var(--admin-muted)]">{children}</code>;
}

export function AdminMissingValue() {
  return <span aria-label="Không có dữ liệu" className="text-[var(--admin-muted)]">—</span>;
}
