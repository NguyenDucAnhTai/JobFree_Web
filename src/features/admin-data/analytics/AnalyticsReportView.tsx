import { useState } from "react";
import type { ReactNode } from "react";
import {
  AdminAsyncState,
  AdminChartContainer,
  AdminDashboardSkeleton,
  AdminDataTable,
  AdminDateRangeFilter,
  AdminFilterBar,
  AdminFreshnessIndicator,
  AdminKpiCard,
  AdminPageContent,
  AdminPageHeader,
  AdminSection,
  AdminSectionHeader,
} from "../../../components/admin";
import type { AdminTableColumn } from "../../../components/admin";
import { useAuthStore } from "../../../stores";
import { useAdminResource } from "../reports/useAdminResource";
import {
  ANALYTICS_CAPABILITY,
  ANALYTICS_MAX_RANGE_DAYS,
  defaultAnalyticsRange,
  formatChange,
  toFreshnessState,
  validateAnalyticsRange,
} from "./analytics.query";
import type { AnalyticsRange, FreshnessState } from "./analytics.query";
import { analyticsReports } from "./analytics.schema";
import type { AnalyticsData, AnalyticsReportKey } from "./analytics.schema";
import { analyticsService } from "./analytics.service";

export interface AnalyticsKpi {
  label: string;
  /** Giá trị đã định dạng; null = backend chưa có số. */
  value: string | null;
  change?: number | null;
  /** Mô tả thêm (đơn vị so sánh, ghi chú). */
  note?: string;
}

function kpiDescription(kpi: AnalyticsKpi): string | undefined {
  const change = formatChange(kpi.change);
  const parts = [change ? `Thay đổi: ${change}` : null, kpi.note ?? null].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

export function AnalyticsKpiGrid({ items, freshness }: { items: readonly AnalyticsKpi[]; freshness: FreshnessState }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((kpi) => (
        <AdminKpiCard
          key={kpi.label}
          label={kpi.label}
          value={kpi.value ?? undefined}
          state={kpi.value === null ? "missing" : freshness === "stale" ? "stale" : freshness === "partial" ? "partial" : "ready"}
          description={kpiDescription(kpi)}
        />
      ))}
    </div>
  );
}

export function AnalyticsChart({ title, description, isEmpty, children }: {
  title: string;
  description?: string;
  isEmpty: boolean;
  children: ReactNode;
}) {
  return (
    <AdminChartContainer title={title} description={description} state={isEmpty ? "empty" : "ready"}>
      {isEmpty ? null : children}
    </AdminChartContainer>
  );
}

export function AnalyticsTable<TRow>({ title, description, columns, rows, getRowId, isRefreshing }: {
  title: string;
  description?: string;
  columns: readonly AdminTableColumn<TRow>[];
  rows: readonly TRow[];
  getRowId: (row: TRow, index: number) => string;
  isRefreshing?: boolean;
}) {
  const indexed = rows.map((row, index) => ({ row, id: getRowId(row, index) }));
  const indexedColumns = columns.map((column) => ({ ...column, cell: (item: { row: TRow; id: string }) => column.cell(item.row) }));
  return (
    <AdminSection>
      <AdminSectionHeader title={title} description={description} />
      <AdminDataTable caption={title} columns={indexedColumns} rows={indexed} getRowId={(item) => item.id} isRefreshing={isRefreshing} />
    </AdminSection>
  );
}

function rangeErrorMessage(range: AnalyticsRange): string | null {
  const error = validateAnalyticsRange(range);
  if (error === "range-too-long") return `Khoảng ngày tối đa ${ANALYTICS_MAX_RANGE_DAYS} ngày.`;
  // invalid-date và start-not-before-end đã được AdminDateRangeFilter báo ngay dưới ô chọn ngày.
  return error ? "Chọn khoảng ngày hợp lệ để xem số liệu." : null;
}

function SourceNotice({ freshness, partialSources }: { freshness: FreshnessState; partialSources: readonly string[] }) {
  if (freshness !== "unknown" && freshness !== "partial") return null;
  return (
    <div role="status" className="rounded-md border border-[var(--admin-warning)] bg-[var(--admin-surface)] p-3 text-sm">
      <p className="font-medium">
        {freshness === "unknown" ? "Nguồn số liệu chưa sẵn sàng" : "Số liệu chưa đầy đủ"}
      </p>
      <p className="mt-1 text-[var(--admin-muted)]">
        Ô hiển thị "—" hoặc "Chưa có dữ liệu" là chưa có số từ nguồn, không phải bằng 0.
        {partialSources.length > 0 && <> Nguồn thiếu: <span className="font-mono text-xs">{partialSources.join(", ")}</span>.</>}
      </p>
    </div>
  );
}

/**
 * Khung chung cho một màn AN-0xx: tiêu đề, bộ lọc ngày, độ mới, cảnh báo nguồn thiếu,
 * loading/error/retry. Nội dung số liệu do `children(data)` dựng.
 */
export function AnalyticsReportPage<K extends AnalyticsReportKey>({ report, title, description, children }: {
  report: K;
  title: string;
  description: string;
  children: (data: AnalyticsData<K>, context: { freshness: FreshnessState; refreshing: boolean }) => ReactNode;
}) {
  const [range, setRange] = useState<AnalyticsRange>(() => defaultAnalyticsRange());
  const rangeError = rangeErrorMessage(range);
  // Thiếu capability thì không gọi API: 403 CAPABILITY_REQUIRED làm auth store xác minh lại phiên và
  // remount trang, nên gọi khi biết chắc thiếu quyền sẽ thành vòng lặp tải lại. Backend vẫn là nơi chặn thật.
  const allowed = useAuthStore((auth) => auth.hasCapability(ANALYTICS_CAPABILITY));
  const key = rangeError || !allowed ? null : `${report}:${range.from}:${range.to}`;
  const { state, reload } = useAdminResource<AnalyticsData<K>>(key, (signal) => analyticsService.get(report, range, signal));
  const defaultRange = defaultAnalyticsRange();
  const isDefaultRange = range.from === defaultRange.from && range.to === defaultRange.to;

  return (
    <AdminPageContent>
      <AdminPageHeader title={title} description={`${description} (${analyticsReports[report].code})`} />
      <AdminFilterBar activeCount={isDefaultRange ? 0 : 1} onClear={isDefaultRange ? undefined : () => setRange(defaultRange)}>
        <AdminDateRangeFilter
          label="Thời gian"
          from={range.from}
          to={range.to}
          onFromChange={(from) => setRange((current) => ({ ...current, from }))}
          onToChange={(to) => setRange((current) => ({ ...current, to }))}
        />
      </AdminFilterBar>
      {!allowed ? (
        <AdminAsyncState kind="forbidden" description="Phiên của bạn chưa có quyền xem số liệu phân tích (operations.dashboard.read)." />
      ) : rangeError ? (
        <AdminAsyncState kind="validation-error" description={rangeError} />
      ) : state.status === "loading" ? (
        <AdminAsyncState kind="loading" loadingView={<AdminDashboardSkeleton />} />
      ) : state.status === "error" ? (
        <AdminAsyncState kind="error" error={state.error} onRetry={reload} />
      ) : (
        <ReadyView data={state.data} refreshing={state.refreshing}>{children}</ReadyView>
      )}
    </AdminPageContent>
  );
}

function ReadyView<K extends AnalyticsReportKey>({ data, refreshing, children }: {
  data: AnalyticsData<K>;
  refreshing: boolean;
  children: (data: AnalyticsData<K>, context: { freshness: FreshnessState; refreshing: boolean }) => ReactNode;
}) {
  const freshness = toFreshnessState(data.freshness.freshness);
  return (
    <div className="space-y-6" aria-busy={refreshing}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AdminFreshnessIndicator state={freshness} computedAt={data.freshness.computedAt} watermark={data.freshness.sourceWatermark || null} />
        {refreshing && <span role="status" className="text-xs text-[var(--admin-muted)]">Đang cập nhật…</span>}
      </div>
      <SourceNotice freshness={freshness} partialSources={data.freshness.partialSources} />
      {children(data, { freshness, refreshing })}
    </div>
  );
}
