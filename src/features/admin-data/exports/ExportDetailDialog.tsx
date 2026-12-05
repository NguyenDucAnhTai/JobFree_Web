import type { ReactNode } from "react";
import {
  AdminAsyncState,
  AdminDateTimeDisplay,
  AdminDetailSection,
  AdminDialog,
  AdminIdentifier,
  AdminKeyValueList,
  AdminMissingValue,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "../../../components/admin";
import type { ExportJob } from "../reports/reports.schema";
import { reportsService } from "../reports/reports.service";
import { useAdminResource } from "../reports/useAdminResource";
import { EXPORTS_POLL_INTERVAL_MS, exportStatePresentation, isActiveExportState } from "./exports.url";
import { useSettledPolling } from "./useSettledPolling";

function optional(value: string | number | null | undefined, render?: (value: string | number) => ReactNode) {
  if (value === null || value === undefined || value === "") return <AdminMissingValue />;
  return render ? render(value) : String(value);
}

export function ExportStateBadge({ job }: { job: Pick<ExportJob, "state" | "progressPercent"> }) {
  const presentation = exportStatePresentation(job.state);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <AdminStatusBadge state={job.state} label={presentation.label} tone={presentation.tone} />
      {job.state === "RUNNING" && <span className="text-xs tabular-nums text-[var(--admin-muted)]">{job.progressPercent}%</span>}
    </span>
  );
}

function ExportDetail({ job, reportTypeName }: { job: ExportJob; reportTypeName: string | null }) {
  return (
    <div className="space-y-5">
      <AdminDetailSection title="Thông tin export">
        <AdminKeyValueList items={[
          { label: "Mã export", value: <AdminIdentifier>{job.id}</AdminIdentifier> },
          { label: "Loại báo cáo", value: reportTypeName ? <>{reportTypeName} <AdminIdentifier>{job.reportType}</AdminIdentifier></> : <AdminIdentifier>{job.reportType}</AdminIdentifier> },
          { label: "Định dạng", value: job.format },
          { label: "Trạng thái", value: <ExportStateBadge job={job} /> },
          { label: "Mã lỗi", value: optional(job.failureCode, (code) => <AdminIdentifier>{code}</AdminIdentifier>) },
          { label: "Số dòng", value: optional(job.rowCount, (count) => Number(count).toLocaleString("vi-VN")) },
          { label: "Tạo lúc", value: <AdminDateTimeDisplay value={job.createdAt} /> },
          { label: "Cập nhật lúc", value: <AdminDateTimeDisplay value={job.updatedAt} /> },
          { label: "Hết hạn tải", value: job.expiresAt ? <AdminDateTimeDisplay value={job.expiresAt} /> : <AdminMissingValue /> },
        ]} />
      </AdminDetailSection>
      <AdminDetailSection title="Phạm vi dữ liệu" description="Ngày kết thúc không được tính (khoảng [from, to)).">
        <AdminKeyValueList items={[
          { label: "Từ", value: <AdminDateTimeDisplay value={job.filters.from} /> },
          { label: "Đến", value: <AdminDateTimeDisplay value={job.filters.to} /> },
          { label: "Múi giờ", value: job.filters.timezone },
          { label: "Khu vực", value: optional(job.filters.regionId, (id) => <AdminIdentifier>{id}</AdminIdentifier>) },
          { label: "Dịch vụ", value: optional(job.filters.serviceId, (id) => <AdminIdentifier>{id}</AdminIdentifier>) },
          { label: "Gói ưu tiên", value: optional(job.filters.priorityTierId, (id) => <AdminIdentifier>{id}</AdminIdentifier>) },
        ]} />
      </AdminDetailSection>
      <AdminDetailSection title="Nguồn và phiên bản">
        <AdminKeyValueList items={[
          { label: "Snapshot", value: optional(job.snapshotId, (id) => <AdminIdentifier>{id}</AdminIdentifier>) },
          { label: "Watermark nguồn", value: optional(job.sourceWatermark) },
          { label: "Schema", value: job.schemaVersion },
          { label: "Phiên bản bản ghi", value: job.version },
        ]} />
      </AdminDetailSection>
      {job.state === "READY" && (
        <p role="note" className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] p-3 text-sm text-[var(--admin-muted)]">
          File đã sẵn sàng nhưng Admin backend chưa có API tải xuống (EX-006), nên chưa có nút tải.
        </p>
      )}
    </div>
  );
}

/** EX-004 — chi tiết một export, mở theo `?export=<id>` trên URL. 404 hiển thị trạng thái không tìm thấy. */
export default function ExportDetailDialog({ exportId, reportTypeNames, onClose }: {
  exportId: string | null;
  reportTypeNames: ReadonlyMap<string, string>;
  onClose: () => void;
}) {
  const { state, reload } = useAdminResource<ExportJob>(
    exportId ? `export:${exportId}` : null,
    (signal) => reportsService.getExport(exportId ?? "", signal),
  );
  const active = state.status === "ready" && isActiveExportState(state.data.state);

  useSettledPolling(active, !(state.status === "ready" && state.refreshing), reload, EXPORTS_POLL_INTERVAL_MS);

  return (
    <AdminDialog
      open={exportId !== null}
      onOpenChange={(open) => { if (!open) onClose(); }}
      title="Chi tiết export"
      description="Chỉ đọc. Hủy, thử lại và tải file chưa có API ở Admin backend."
    >
      {state.status === "loading" ? (
        <AdminAsyncState kind="loading" loadingView={<AdminTableSkeleton rows={6} columns={2} />} />
      ) : state.status === "error" ? (
        <AdminAsyncState kind="error" error={state.error} onRetry={reload} />
      ) : (
        <div aria-busy={state.refreshing}>
          {state.refreshing && <p role="status" className="mb-3 text-xs text-[var(--admin-muted)]">Đang cập nhật…</p>}
          <ExportDetail job={state.data} reportTypeName={reportTypeNames.get(state.data.reportType) ?? null} />
        </div>
      )}
    </AdminDialog>
  );
}
