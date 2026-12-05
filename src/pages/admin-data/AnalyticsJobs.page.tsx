import type { AdminTableColumn } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, show } from "../../features/admin-data/analytics/analytics.format";
import { formatCount, formatMinutes, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { JobsViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = JobsViewData["rows"][number];

const columns: AdminTableColumn<Row>[] = [
  { id: "region", header: "Khu vực", cell: (row) => row.regionName ?? "—" },
  { id: "total", header: "Tổng ca", align: "end", cell: (row) => formatCount(row.jobsTotal) },
  { id: "completed", header: "Hoàn thành", align: "end", cell: (row) => formatCount(row.jobsCompleted) },
  { id: "cancelled", header: "Đã hủy", align: "end", cell: (row) => formatCount(row.jobsCancelled) },
  { id: "gmv", header: "GMV", align: "end", cell: (row) => formatMoney(row.gmv) },
  { id: "match", header: "Ghép TB", align: "end", cell: (row) => formatMinutes(row.meanMatchMinutes) },
];

// AN-003 — Phân tích ca làm.
export default function AnalyticsJobsPage() {
  return (
    <AnalyticsReportPage report="jobs" title="Phân tích ca làm" description="Số ca, tỉ lệ hoàn thành, thời gian ghép và giá trị ca">
      {({ viewData }, { freshness, refreshing }) => (
        <>
          <AnalyticsKpiGrid
            freshness={freshness}
            items={[
              { label: "Ca tạo 7 ngày", value: show(viewData.kpis.jobsCreated7d, formatCount), change: viewData.kpis.jobsChange },
              { label: "Tỉ lệ hoàn thành", value: show(viewData.kpis.completionRate, formatRate), change: viewData.kpis.completionChange },
              { label: "Thời gian ghép TB", value: show(viewData.kpis.meanMatchMinutes, formatMinutes), change: viewData.kpis.matchChange },
              { label: "Giá trị ca TB", value: show(viewData.kpis.meanJobValue, formatMoney), change: viewData.kpis.valueChange },
            ]}
          />
          <AnalyticsTable title="Theo khu vực" columns={columns} rows={viewData.rows} getRowId={(row, i) => row.regionId ?? `row-${i}`} isRefreshing={refreshing} />
        </>
      )}
    </AnalyticsReportPage>
  );
}
