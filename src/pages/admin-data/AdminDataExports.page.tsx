import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AdminAsyncState,
  AdminDataTable,
  AdminDateRangeFilter,
  AdminDateTimeDisplay,
  AdminFilterBar,
  AdminMissingValue,
  AdminPageContent,
  AdminPageHeader,
  AdminSearchInput,
  AdminSection,
  AdminSectionHeader,
  AdminSelectFilter,
  AdminTableSkeleton,
} from "../../components/admin";
import type { AdminTableColumn } from "../../components/admin";
import { Button } from "../../components/ui/button";
import ExportDetailDialog, { ExportStateBadge } from "../../features/admin-data/exports/ExportDetailDialog";
import {
  countActiveExportsFilters,
  exportsDateRangeIssue,
  exportsQueryKey,
  exportStatePresentation,
  readExportDetailId,
  readExportsFilters,
  writeExportDetailId,
  writeExportsFilters,
} from "../../features/admin-data/exports/exports.url";
import { useExportsList } from "../../features/admin-data/exports/useExportsList";
import { EMPTY_EXPORTS_FILTERS, EXPORT_STATES } from "../../features/admin-data/reports/reports.query";
import type { ExportsFilterState } from "../../features/admin-data/reports/reports.query";
import type { ExportJob, ReportType } from "../../features/admin-data/reports/reports.schema";
import { reportsService } from "../../features/admin-data/reports/reports.service";
import { useAdminResource } from "../../features/admin-data/reports/useAdminResource";

const ALL = "__all__";
const SEARCH_DEBOUNCE_MS = 400;

const STATE_OPTIONS = [
  { value: ALL, label: "Tất cả trạng thái" },
  ...EXPORT_STATES.map((state) => ({ value: state, label: exportStatePresentation(state).label })),
];

/** AD-18a — Hàng đợi export (EX-002 danh sách, EX-004 chi tiết). Chỉ đọc: EX-003/005/006 chưa có ở Admin backend. */
export default function AdminDataExportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => readExportsFilters(searchParams), [searchParams]);
  const detailId = readExportDetailId(searchParams);
  const [searchDraft, setSearchDraft] = useState(filters.search);
  const [urlSearch, setUrlSearch] = useState(filters.search);
  // URL đổi từ ngoài (back/forward, xóa bộ lọc) thì ô tìm kiếm theo URL.
  if (filters.search !== urlSearch) {
    setUrlSearch(filters.search);
    setSearchDraft(filters.search);
  }

  const updateFilters = (patch: Partial<ExportsFilterState>) => {
    setSearchParams((current) => writeExportsFilters(current, { ...readExportsFilters(current), ...patch }), { replace: true });
  };

  // AdminDateRangeFilter gọi onFromChange rồi onToChange liền nhau; hai lần setSearchParams cùng lúc
  // ghi đè nhau (cả hai đọc cùng URL cũ), nên gom lại và ghi một lần.
  const pendingRange = useRef<Partial<Pick<ExportsFilterState, "from" | "to">> | null>(null);
  const updateRange = (patch: Partial<Pick<ExportsFilterState, "from" | "to">>) => {
    const scheduled = pendingRange.current !== null;
    pendingRange.current = { ...pendingRange.current, ...patch };
    if (scheduled) return;
    queueMicrotask(() => {
      const range = pendingRange.current;
      pendingRange.current = null;
      if (range) updateFilters(range);
    });
  };

  // Ô tìm kiếm ghi vào URL sau khi ngừng gõ, để không gọi API theo từng phím.
  useEffect(() => {
    if (searchDraft.trim() === filters.search.trim()) return undefined;
    const timer = window.setTimeout(() => {
      setSearchParams((current) => writeExportsFilters(current, { ...readExportsFilters(current), search: searchDraft }), { replace: true });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchDraft, filters.search, setSearchParams]);

  const dateIssue = exportsDateRangeIssue(filters);
  const key = dateIssue ? null : exportsQueryKey(filters);
  const list = useExportsList(filters, key);

  const reportTypes = useAdminResource<readonly ReportType[]>("report-types", (signal) => reportsService.listReportTypes(signal));
  const reportTypeNames = useMemo(
    () => new Map(reportTypes.state.status === "ready" ? reportTypes.state.data.map((type) => [type.id, type.name] as const) : []),
    [reportTypes.state],
  );
  const reportTypeOptions = [
    { value: ALL, label: "Tất cả loại báo cáo" },
    ...(reportTypes.state.status === "ready" ? reportTypes.state.data.map((type) => ({ value: type.id, label: type.name || type.id })) : []),
    // Giá trị đang lọc từ URL vẫn hiển thị khi registry chưa tải xong hoặc không còn loại đó.
    ...(filters.reportType && !reportTypeNames.has(filters.reportType) ? [{ value: filters.reportType, label: filters.reportType }] : []),
  ];

  const activeCount = countActiveExportsFilters(filters);
  const clearFilters = () => {
    setSearchDraft("");
    setSearchParams((current) => writeExportsFilters(current, EMPTY_EXPORTS_FILTERS), { replace: true });
  };
  // Mở chi tiết thêm một mục lịch sử (Back đóng dialog); đóng thì thay mục hiện tại.
  const openDetail = (id: string | null) => setSearchParams((current) => writeExportDetailId(current, id), { replace: id === null });

  const columns: AdminTableColumn<ExportJob>[] = [
    {
      id: "reportType",
      header: "Loại báo cáo",
      cell: (job) => <span className="font-medium">{reportTypeNames.get(job.reportType) ?? job.reportType}</span>,
    },
    { id: "format", header: "Định dạng", cell: (job) => job.format },
    { id: "state", header: "Trạng thái", cell: (job) => <ExportStateBadge job={job} /> },
    { id: "createdAt", header: "Tạo lúc", cell: (job) => <AdminDateTimeDisplay value={job.createdAt} /> },
    {
      id: "rowCount",
      header: "Số dòng",
      align: "end",
      cell: (job) => (job.rowCount === null ? <AdminMissingValue /> : <span className="tabular-nums">{job.rowCount.toLocaleString("vi-VN")}</span>),
    },
    { id: "expiresAt", header: "Hết hạn tải", cell: (job) => (job.expiresAt ? <AdminDateTimeDisplay value={job.expiresAt} /> : <AdminMissingValue />) },
  ];

  return (
    <AdminPageContent>
      <AdminPageHeader
        title="Xuất dữ liệu"
        description="Lịch sử export của bạn (EX-002). Chỉ đọc: Admin backend chưa có API tạo, hủy, thử lại hay tải file export."
      />
      <AdminFilterBar activeCount={activeCount} onClear={activeCount > 0 ? clearFilters : undefined}>
        <AdminSearchInput
          label="Tìm kiếm"
          placeholder="Mã export hoặc loại báo cáo"
          value={searchDraft}
          maxLength={100}
          onChange={(event) => setSearchDraft(event.target.value)}
        />
        <AdminSelectFilter
          label="Trạng thái"
          options={STATE_OPTIONS}
          value={filters.state || ALL}
          onChange={(value) => updateFilters({ state: value === ALL ? "" : value })}
        />
        <AdminSelectFilter
          label="Loại báo cáo"
          options={reportTypeOptions}
          value={filters.reportType || ALL}
          onChange={(value) => updateFilters({ reportType: value === ALL ? "" : value })}
        />
        <AdminDateRangeFilter
          label="Ngày tạo"
          from={filters.from}
          to={filters.to}
          onFromChange={(from) => updateRange({ from })}
          onToChange={(to) => updateRange({ to })}
        />
      </AdminFilterBar>
      {reportTypes.state.status === "error" && (
        <p role="status" className="text-xs text-[var(--admin-muted)]">
          Không tải được danh sách loại báo cáo (EX-001); bảng hiển thị mã loại báo cáo.{" "}
          <Button variant="ghost" size="sm" onClick={reportTypes.reload}>Thử lại</Button>
        </p>
      )}

      {dateIssue ? (
        <AdminAsyncState
          kind="validation-error"
          description={dateIssue === "incomplete" ? "Chọn đủ ngày bắt đầu và ngày kết thúc để lọc theo ngày tạo." : "Khoảng ngày không hợp lệ."}
        />
      ) : list.state.status === "loading" ? (
        <AdminAsyncState kind="loading" loadingView={<AdminTableSkeleton rows={6} columns={6} />} />
      ) : list.state.status === "error" ? (
        <AdminAsyncState kind="error" error={list.state.error} onRetry={list.reload} />
      ) : list.items.length === 0 ? (
        <AdminAsyncState
          kind={activeCount > 0 ? "no-results" : "empty"}
          description={activeCount > 0 ? undefined : "Bạn chưa có export nào."}
        />
      ) : (
        <AdminSection aria-busy={list.state.refreshing}>
          <AdminSectionHeader
            title="Hàng đợi export"
            description={list.polling
              ? "Còn export đang chờ hoặc đang chạy: tự làm mới mỗi 15 giây."
              : list.pollingPaused
                ? "Đã tải thêm trang nên tạm dừng tự làm mới. Bấm “Làm mới” để về trang đầu và cập nhật trạng thái."
                : undefined}
            actions={(
              <span className="flex items-center gap-2">
                {list.state.refreshing && <span role="status" className="text-xs text-[var(--admin-muted)]">Đang cập nhật…</span>}
                <Button variant="outline" size="sm" onClick={list.reload}>Làm mới</Button>
              </span>
            )}
          />
          <AdminDataTable
            caption="Hàng đợi export"
            columns={columns}
            rows={list.items}
            getRowId={(job) => job.id}
            isRefreshing={list.state.refreshing}
            renderRowActions={(job) => (
              <Button variant="outline" size="sm" onClick={() => openDetail(job.id)}>Chi tiết</Button>
            )}
          />
          {list.loadMoreError && (
            <AdminAsyncState kind="error" error={list.loadMoreError} onRetry={list.loadMore} />
          )}
          {list.hasMore && !list.loadMoreError && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={list.loadMore} disabled={list.loadingMore} aria-busy={list.loadingMore}>
                {list.loadingMore ? "Đang tải…" : "Tải thêm"}
              </Button>
            </div>
          )}
        </AdminSection>
      )}

      <ExportDetailDialog exportId={detailId} reportTypeNames={reportTypeNames} onClose={() => openDetail(null)} />
    </AdminPageContent>
  );
}
