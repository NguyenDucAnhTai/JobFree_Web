import type { AdminTableColumn } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, show } from "../../features/admin-data/analytics/analytics.format";
import { formatCount, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { AreasViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = AreasViewData["rows"][number];

const columns: AdminTableColumn<Row>[] = [
  { id: "region", header: "Khu vực", cell: (row) => row.regionName ?? "—" },
  { id: "jobs", header: "Ca 30 ngày", align: "end", cell: (row) => formatCount(row.jobs30d) },
  { id: "gmv", header: "GMV 30 ngày", align: "end", cell: (row) => formatMoney(row.gmv30d) },
  { id: "workers", header: "Worker hoạt động", align: "end", cell: (row) => formatCount(row.activeWorkers) },
  { id: "employers", header: "Employer hoạt động", align: "end", cell: (row) => formatCount(row.activeEmployers) },
  { id: "fill", header: "Tỉ lệ lấp ca", align: "end", cell: (row) => formatRate(row.fillRate) },
];

// AN-010 — Phân tích khu vực.
export default function AnalyticsAreasPage() {
  return (
    <AnalyticsReportPage report="areas" title="Phân tích khu vực" description="Khu vực hoạt động, GMV, mật độ ca và độ phủ Worker">
      {({ viewData }, { freshness, refreshing }) => (
        <>
          <AnalyticsKpiGrid
            freshness={freshness}
            items={[
              { label: "Khu vực hoạt động", value: show(viewData.kpis.activeRegionCount, formatCount) },
              { label: "GMV khu vực dẫn đầu", value: show(viewData.kpis.topRegionGmv, formatMoney), change: viewData.kpis.topRegionGrowth },
              { label: "Ca TB mỗi khu vực", value: show(viewData.kpis.meanJobsPerRegion, formatCount), change: viewData.kpis.meanJobsChange },
              { label: "Độ phủ Worker", value: show(viewData.kpis.workerCoveragePct, formatRate), change: viewData.kpis.coverageChange },
            ]}
          />
          <AnalyticsTable title="Theo khu vực" columns={columns} rows={viewData.rows} getRowId={(row, i) => row.regionId ?? `row-${i}`} isRefreshing={refreshing} />
        </>
      )}
    </AnalyticsReportPage>
  );
}
