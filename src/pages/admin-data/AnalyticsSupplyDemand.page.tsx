import type { AdminTableColumn } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { show } from "../../features/admin-data/analytics/analytics.format";
import { formatCount, formatDecimal } from "../../features/admin-data/analytics/analytics.query";
import type { SupplyDemandViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = SupplyDemandViewData["rows"][number];

// marketState là nhãn do backend trả; hiển thị nguyên, không tự suy enum.
const columns: AdminTableColumn<Row>[] = [
  { id: "region", header: "Khu vực", cell: (row) => row.regionName ?? "—" },
  { id: "demand", header: "Nhu cầu (ca/ngày)", align: "end", cell: (row) => formatCount(row.demandJobsPerDay) },
  { id: "supply", header: "Worker sẵn sàng", align: "end", cell: (row) => formatCount(row.eligibleAvailableWorkers) },
  { id: "gap", header: "Chênh lệch", align: "end", cell: (row) => formatDecimal(row.gap) },
  { id: "state", header: "Trạng thái", cell: (row) => row.marketState ?? "—" },
];

// AN-007 — Cung & cầu.
export default function AnalyticsSupplyDemandPage() {
  return (
    <AnalyticsReportPage report="supplyDemand" title="Cung & cầu" description="Chỉ số nhu cầu, nguồn cung và khu vực thiếu/thừa Worker">
      {({ viewData }, { freshness, refreshing }) => (
        <>
          <AnalyticsKpiGrid
            freshness={freshness}
            items={[
              { label: "Chỉ số nhu cầu", value: show(viewData.kpis.demandIndex, formatDecimal), change: viewData.kpis.demandChange },
              { label: "Chỉ số nguồn cung", value: show(viewData.kpis.supplyIndex, formatDecimal), change: viewData.kpis.supplyChange },
              { label: "Khu vực thiếu Worker", value: show(viewData.kpis.shortageRegionCount, formatCount), note: viewData.kpis.shortageRegionNames ?? undefined },
              { label: "Khu vực thừa Worker", value: show(viewData.kpis.surplusRegionCount, formatCount), note: viewData.kpis.surplusRegionNames ?? undefined },
            ]}
          />
          <AnalyticsTable title="Theo khu vực" columns={columns} rows={viewData.rows} getRowId={(row, i) => row.regionId ?? `row-${i}`} isRefreshing={refreshing} />
        </>
      )}
    </AnalyticsReportPage>
  );
}
