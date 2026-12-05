import type { AdminTableColumn } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, show } from "../../features/admin-data/analytics/analytics.format";
import { formatCount, formatDecimal, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { WorkersViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = WorkersViewData["rows"][number];

// Backend chỉ trả bí danh (pseudonym), không có tên/SĐT thật: giữ nguyên, không tra cứu thêm.
const columns: AdminTableColumn<Row>[] = [
  { id: "worker", header: "Worker (bí danh)", cell: (row) => row.workerPseudonym ?? "—" },
  { id: "jobs", header: "Ca hoàn thành 30 ngày", align: "end", cell: (row) => formatCount(row.completedJobs30d) },
  { id: "earnings", header: "Thu nhập đã chi trả", align: "end", cell: (row) => formatMoney(row.paidOutEarnings) },
  { id: "rating", header: "Đánh giá TB", align: "end", cell: (row) => formatDecimal(row.ratingAverage) },
  { id: "ontime", header: "Đúng giờ", align: "end", cell: (row) => formatRate(row.onTimeRate) },
];

// AN-004 — Phân tích Worker.
export default function AnalyticsWorkersPage() {
  return (
    <AnalyticsReportPage report="workers" title="Phân tích Worker" description="Worker hoạt động, onboarding, thu nhập và tỉ lệ nhận việc">
      {({ viewData }, { freshness, refreshing }) => (
        <>
          <AnalyticsKpiGrid
            freshness={freshness}
            items={[
              { label: "Worker đã xác minh hoạt động", value: show(viewData.kpis.activeVerifiedWorkers, formatCount), change: viewData.kpis.activeChange },
              { label: "Onboard 7 ngày", value: show(viewData.kpis.onboardedWorkers7d, formatCount), change: viewData.kpis.onboardingChange },
              { label: "Thu nhập tuần TB", value: show(viewData.kpis.meanWeeklyEarnings, formatMoney), change: viewData.kpis.earningsChange },
              { label: "Tỉ lệ nhận việc", value: show(viewData.kpis.offerAcceptanceRate, formatRate), change: viewData.kpis.acceptanceChange },
            ]}
          />
          <AnalyticsTable title="Worker nổi bật" columns={columns} rows={viewData.rows} getRowId={(row, i) => `${row.workerPseudonym ?? "worker"}-${i}`} isRefreshing={refreshing} />
        </>
      )}
    </AnalyticsReportPage>
  );
}
