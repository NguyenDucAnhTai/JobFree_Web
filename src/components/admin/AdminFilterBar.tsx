import { useId } from "react";
import type { ChangeEventHandler, InputHTMLAttributes, ReactNode } from "react";
import { CalendarDays, Search } from "lucide-react";
import { addDays, format, isValid, parseISO, subDays } from "date-fns";
import { vi } from "date-fns/locale";
import { DayPicker } from "react-day-picker";
import type { DateRange } from "react-day-picker";
import { cn } from "../../utils/cn.util";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Popover, Select } from "../ui/admin-controls";
import { validateAdminDateRange } from "./admin-date-range";

export function AdminFilterBar({
  children,
  activeCount,
  onClear,
  className,
}: {
  children: ReactNode;
  activeCount?: number;
  onClear?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 sm:flex-row sm:flex-wrap sm:items-end", className)}>
      <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">{children}</div>
      {onClear && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          Xóa bộ lọc{activeCount ? ` (${activeCount})` : ""}
        </Button>
      )}
    </div>
  );
}

type AdminSearchInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "defaultValue" | "onChange" | "type" | "value"> & {
  label: string;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
};

export function AdminSearchInput({ label, className, ...props }: AdminSearchInputProps) {
  return (
    <label className={cn("grid min-w-48 flex-1 gap-1.5 text-xs font-medium text-[var(--admin-muted)]", className)}>
      <span>{label}</span>
      <span className="relative">
        <Search aria-hidden="true" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)]" />
        <Input {...props} type="search" className="pl-9" />
      </span>
    </label>
  );
}

export interface AdminFilterOption {
  value: string;
  label: string;
}

type AdminSelectFilterProps = {
  label: string;
  options: readonly AdminFilterOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
};

export function AdminSelectFilter({ label, options, value, onChange, disabled, className }: AdminSelectFilterProps) {
  return (
    <label className={cn("grid min-w-40 gap-1.5 text-xs font-medium text-[var(--admin-muted)]", className)}>
      <span>{label}</span>
      <Select aria-label={label} value={value} onValueChange={onChange} disabled={disabled} options={options} />
    </label>
  );
}

export function AdminActiveFilter({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex min-h-7 items-center gap-1 rounded border border-[var(--admin-border)] bg-[var(--admin-secondary)] px-2 text-xs text-[var(--admin-foreground)]">
      {label}
      <Button variant="ghost" size="icon" className="size-6 min-h-6" aria-label={`Xóa bộ lọc ${label}`} onClick={onRemove}>×</Button>
    </span>
  );
}

export function AdminDateRangeFilter({
  label,
  from,
  to,
  onFromChange,
  onToChange,
}: {
  label: string;
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
}) {
  const errorId = useId();
  const startDate = parseDateOnly(from);
  const exclusiveEndDate = parseDateOnly(to);
  const selectedRange: DateRange | undefined = startDate ? {
    from: startDate,
    to: exclusiveEndDate && exclusiveEndDate > startDate ? subDays(exclusiveEndDate, 1) : undefined,
  } : undefined;
  const selectedLabel = startDate
    ? `${format(startDate, "dd/MM/yyyy", { locale: vi })} – ${exclusiveEndDate && exclusiveEndDate > startDate ? format(subDays(exclusiveEndDate, 1), "dd/MM/yyyy", { locale: vi }) : "Chọn ngày kết thúc"}`
    : "Chọn khoảng ngày";
  const rangeError = from && to ? validateAdminDateRange(from, to) : null;
  const errorMessage = rangeError === "invalid-date"
    ? "Ngày không hợp lệ."
    : rangeError === "start-not-before-end"
      ? "Ngày bắt đầu phải trước ngày kết thúc."
      : undefined;
  return (
    <fieldset className="grid min-w-56 gap-1.5 text-xs font-medium text-[var(--admin-muted)]" aria-describedby={errorMessage ? errorId : undefined}>
      <legend>{label} · khoảng ngày</legend>
      <Popover.Root>
        <Popover.Trigger asChild><Button variant="outline" className="w-full justify-start gap-2 font-normal" aria-label={`${label}: ${selectedLabel}`} aria-invalid={Boolean(errorMessage)}><CalendarDays aria-hidden="true" size={16} /><span className="truncate">{selectedLabel}</span></Button></Popover.Trigger>
        <Popover.Content align="start" sideOffset={5} className="w-[min(20rem,calc(100vw-2rem))] p-3">
          <DayPicker
            mode="range"
            locale={vi}
            selected={selectedRange}
            defaultMonth={selectedRange?.from ?? new Date()}
            onSelect={(range) => {
              if (!range?.from) {
                onFromChange("");
                onToChange("");
                return;
              }
              onFromChange(format(range.from, "yyyy-MM-dd"));
              onToChange(range.to ? format(addDays(range.to, 1), "yyyy-MM-dd") : "");
            }}
            className="admin-calendar"
            aria-label={`${label} · chọn khoảng ngày`}
          />
          <p className="border-t border-[var(--admin-border)] pt-2 text-xs text-[var(--admin-muted)]">Cả ngày bắt đầu và ngày kết thúc chọn trên lịch đều được tính.</p>
        </Popover.Content>
      </Popover.Root>
      {errorMessage && <p id={errorId} role="alert" className="text-xs text-[var(--admin-danger-foreground)]">{errorMessage}</p>}
    </fieldset>
  );
}

function parseDateOnly(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = parseISO(value);
  return isValid(date) && format(date, "yyyy-MM-dd") === value ? date : undefined;
}

export function AdminDateFilter({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
}) {
  return <label className="grid min-w-40 gap-1.5 text-xs font-medium text-[var(--admin-muted)]"><span>{label}</span><Input aria-label={label} type="date" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} /></label>;
}
