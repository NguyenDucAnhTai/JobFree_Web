import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AdminAsyncState,
  AdminDataTable,
  AdminDateTimeDisplay,
  AdminDetailSection,
  AdminDialog,
  AdminIdentifier,
  AdminKeyValueList,
  AdminMissingValue,
  AdminPageContent,
  AdminPageHeader,
  AdminRowActionMenu,
  AdminSection,
  AdminSectionHeader,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "../../../components/admin";
import type { AdminTableColumn } from "../../../components/admin";
import { Button } from "../../../components/ui/button";
import type { ReportSchedule, ReportType } from "../reports/reports.schema";
import { reportsService } from "../reports/reports.service";
import { useAdminResource } from "../reports/useAdminResource";
import {
  readReportsUrlState,
  withReportSchedule,
  withReportsTab,
} from "./reportSchedules.url";
import type { ReportsTab } from "./reportSchedules.url";

function optional(value: string | number | null | undefined, render?: (value: string | number) => ReactNode) {
  if (value === null || value === undefined || value === "") return <AdminMissingValue />;
  return render ? render(value) : String(value);
}

function countLabel(count: number) {
  return `${count.toLocaleString("vi-VN")} mục`;
}

const reportTypeColumns: readonly AdminTableColumn<ReportType>[] = [
  {
    id: "name",
    header: "Tên báo cáo",
    cell: (reportType) => (
      <div className="space-y-1">
        <p className="font-medium">{reportType.name}</p>
        <AdminIdentifier>{reportType.id}</AdminIdentifier>
      </div>
    ),
  },
  { id: "formats", header: "Định dạng", cell: (reportType) => reportType.allowedFormats.join(", ") },
  { id: "maxRangeDays", header: "Khoảng tối đa", align: "end", cell: (reportType) => `${reportType.maxRangeDays.toLocaleString("vi-VN")} ngày` },
  { id: "sensitivity", header: "Độ nhạy", cell: (reportType) => reportType.sensitivity },
  { id: "schemaVersion", header: "Phiên bản schema", cell: (reportType) => <AdminIdentifier>{reportType.schemaVersion}</AdminIdentifier> },
  { id: "capability", header: "Capability bắt buộc", cell: (reportType) => <AdminIdentifier>{reportType.requiredCapability}</AdminIdentifier> },
];

const scheduleColumns: readonly AdminTableColumn<ReportSchedule>[] = [
  { id: "reportType", header: "Loại báo cáo", cell: (schedule) => <AdminIdentifier>{schedule.reportType}</AdminIdentifier> },
  { id: "format", header: "Định dạng", cell: (schedule) => schedule.format },
  {
    id: "frequency",
    header: "Lịch cục bộ",
    cell: (schedule) => (
      <div className="space-y-1">
        <p>{schedule.frequency} · {schedule.localTime}</p>
        <p className="text-xs text-[var(--admin-muted)]">weekday (giá trị thô): {optional(schedule.weekday)}</p>
        <p className="text-xs text-[var(--admin-muted)]">Ngày trong tháng: {optional(schedule.dayOfMonth)}</p>
      </div>
    ),
  },
  { id: "timezone", header: "Múi giờ", cell: (schedule) => schedule.timezone },
  {
    id: "status",
    header: "Trạng thái",
    cell: (schedule) => (
      <AdminStatusBadge
        state={schedule.isActive ? "ACTIVE" : "INACTIVE"}
        label={schedule.isActive ? "Đang hoạt động" : "Đã tắt"}
        tone={schedule.isActive ? "success" : "neutral"}
      />
    ),
  },
  { id: "nextRunAt", header: "Lần chạy tiếp theo", cell: (schedule) => <AdminDateTimeDisplay value={schedule.nextRunAt} /> },
];

function ReportTypesSection() {
  const { state, reload } = useAdminResource<readonly ReportType[]>("report-types", (signal) => reportsService.listReportTypes(signal));

  return (
    <AdminSection aria-labelledby="report-types-title">
      <AdminSectionHeader
        title="Loại báo cáo"
        description="Danh mục loại báo cáo và các giới hạn do Backend công bố."
      />
      <span id="report-types-title" className="sr-only">Loại báo cáo</span>
      {state.status === "loading" && <AdminAsyncState kind="loading" loadingView={<AdminTableSkeleton rows={4} columns={6} />} />}
      {state.status === "error" && <AdminAsyncState kind="error" error={state.error} onRetry={reload} />}
      {state.status === "ready" && (
        <AdminDataTable
          caption="Danh sách loại báo cáo"
          columns={reportTypeColumns}
          rows={state.data}
          getRowId={(reportType) => reportType.id}
          isRefreshing={state.refreshing}
        />
      )}
    </AdminSection>
  );
}

function ScheduleDetail({ schedule }: { schedule: ReportSchedule }) {
  return (
    <div className="space-y-5">
      <AdminDetailSection title="Cấu hình lịch">
        <AdminKeyValueList items={[
          { label: "Mã lịch", value: <AdminIdentifier>{schedule.id}</AdminIdentifier> },
          { label: "Loại báo cáo", value: <AdminIdentifier>{schedule.reportType}</AdminIdentifier> },
          { label: "Định dạng", value: schedule.format },
          { label: "Tần suất", value: schedule.frequency },
          { label: "Giờ cục bộ", value: schedule.localTime },
          { label: "Múi giờ", value: schedule.timezone },
          { label: "weekday (giá trị thô)", value: optional(schedule.weekday) },
          { label: "Ngày trong tháng", value: optional(schedule.dayOfMonth) },
          { label: "Kênh giao", value: schedule.delivery },
          {
            label: "Trạng thái",
            value: <AdminStatusBadge state={schedule.isActive ? "ACTIVE" : "INACTIVE"} label={schedule.isActive ? "Đang hoạt động" : "Đã tắt"} tone={schedule.isActive ? "success" : "neutral"} />,
          },
          { label: "Lần chạy tiếp theo", value: <AdminDateTimeDisplay value={schedule.nextRunAt} /> },
        ]} />
      </AdminDetailSection>
      <AdminDetailSection title="Cửa sổ báo cáo">
        <AdminKeyValueList items={[
          { label: "Chế độ", value: schedule.reportWindow.mode },
          { label: "Số ngày", value: optional(schedule.reportWindow.days) },
          { label: "Ranh giới", value: schedule.reportWindow.boundary },
        ]} />
      </AdminDetailSection>
      <AdminDetailSection title="Phạm vi bộ lọc">
        <AdminKeyValueList items={[
          { label: "Khu vực", value: countLabel(schedule.filters.regionIds.length) },
          { label: "Dịch vụ", value: countLabel(schedule.filters.serviceIds.length) },
          { label: "Hạng ưu tiên", value: countLabel(schedule.filters.priorityTierIds.length) },
        ]} />
      </AdminDetailSection>
      <AdminDetailSection title="Thông tin hệ thống">
        <AdminKeyValueList items={[
          { label: "Phiên bản", value: schedule.version.toLocaleString("vi-VN") },
          { label: "Phiên bản registry", value: <AdminIdentifier>{schedule.registrySchemaVersion}</AdminIdentifier> },
          { label: "Tạo lúc", value: <AdminDateTimeDisplay value={schedule.createdAt} /> },
          { label: "Cập nhật lúc", value: <AdminDateTimeDisplay value={schedule.updatedAt} /> },
        ]} />
      </AdminDetailSection>
    </div>
  );
}

function ScheduleDetailDialog({ scheduleId, onClose }: { scheduleId: string | null; onClose: () => void }) {
  const { state, reload } = useAdminResource<ReportSchedule>(
    scheduleId ? `report-schedule:${scheduleId}` : null,
    (signal) => reportsService.getReportSchedule(scheduleId ?? "", signal),
  );

  return (
    <AdminDialog
      open={scheduleId !== null}
      onOpenChange={(open) => { if (!open) onClose(); }}
      title="Chi tiết lịch báo cáo"
      description="Thông tin chỉ đọc từ Backend."
    >
      {state.status === "loading" && <AdminAsyncState kind="loading" loadingView={<AdminTableSkeleton rows={6} columns={2} />} />}
      {state.status === "error" && <AdminAsyncState kind="error" error={state.error} onRetry={reload} />}
      {state.status === "ready" && <ScheduleDetail schedule={state.data} />}
    </AdminDialog>
  );
}

function ReportSchedulesSection({ onOpenSchedule }: { onOpenSchedule: (scheduleId: string) => void }) {
  const { state, reload } = useAdminResource<readonly ReportSchedule[]>("report-schedules", (signal) => reportsService.listReportSchedules(signal));

  return (
    <AdminSection aria-labelledby="report-schedules-title">
      <AdminSectionHeader
        title="Lịch báo cáo"
        description="Danh sách lịch hiện có. Backend chưa cung cấp thao tác tạo, sửa hoặc tắt lịch."
      />
      <span id="report-schedules-title" className="sr-only">Lịch báo cáo</span>
      {state.status === "loading" && <AdminAsyncState kind="loading" loadingView={<AdminTableSkeleton rows={5} columns={7} />} />}
      {state.status === "error" && <AdminAsyncState kind="error" error={state.error} onRetry={reload} />}
      {state.status === "ready" && (
        <AdminDataTable
          caption="Danh sách lịch báo cáo"
          columns={scheduleColumns}
          rows={state.data}
          getRowId={(schedule) => schedule.id}
          isRefreshing={state.refreshing}
          renderRowActions={(schedule) => (
            <AdminRowActionMenu label={`Thao tác cho lịch ${schedule.id}`}>
              <Button variant="outline" size="sm" onClick={() => onOpenSchedule(schedule.id)}>Chi tiết</Button>
            </AdminRowActionMenu>
          )}
        />
      )}
    </AdminSection>
  );
}

export function AdminDataReportsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { tab, scheduleId } = readReportsUrlState(searchParams);

  const selectTab = (nextTab: ReportsTab) => setSearchParams(withReportsTab(searchParams, nextTab));
  const setSchedule = (nextScheduleId: string | null) => setSearchParams(withReportSchedule(searchParams, nextScheduleId), { replace: nextScheduleId === null });

  return (
    <AdminPageContent>
      <AdminPageHeader
        title="Báo cáo và lịch báo cáo"
        description="Tra cứu loại báo cáo và lịch chạy đã cấu hình. Màn hình này chỉ đọc."
      />

      <div role="group" aria-label="Chọn khu vực báo cáo" className="flex flex-wrap gap-2 border-b border-[var(--admin-border)] pb-4">
        <Button variant={tab === "types" ? "primary" : "outline"} aria-pressed={tab === "types"} onClick={() => selectTab("types")}>Loại báo cáo</Button>
        <Button variant={tab === "schedules" ? "primary" : "outline"} aria-pressed={tab === "schedules"} onClick={() => selectTab("schedules")}>Lịch báo cáo</Button>
      </div>

      {tab === "types" ? <ReportTypesSection /> : <ReportSchedulesSection onOpenSchedule={(id) => setSchedule(id)} />}

      <ScheduleDetailDialog scheduleId={scheduleId} onClose={() => setSchedule(null)} />
    </AdminPageContent>
  );
}
