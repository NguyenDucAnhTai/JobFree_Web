import type { AdminTableColumn } from "../../components/admin";
import { formatAdminDate } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { show } from "../../features/admin-data/analytics/analytics.format";
import { formatCount, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { RetentionViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = RetentionViewData["rows"][number];

const weeks = ["w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8"] as const;

const columns: AdminTableColumn<Row>[] = [
  {
    id: "cohort",
    header: "Cohort",
    cell: (row) => row.cohortStart ? `${formatAdminDate(row.cohortStart)}${row.cohortEnd ? ` – ${formatAdminDate(row.cohortEnd)}` : ""}` : "—",
  },
  { id: "size", header: "Quy mô", align: "end", cell: (row) => formatCount(row.cohortSize) },
  ...weeks.map((week, index): AdminTableColumn<Row> => ({ id: week, header: `Tuần ${index + 1}`, align: "end", cell: (row) => formatRate(row[week]) })),
];

// AN-006 — Giữ chân người dùng.
export default function AnalyticsRetentionPage() {
  return (
    <AnalyticsReportPage report="retention" title="Giữ chân người dùng" description="Tỉ lệ quay lại D7/D30/D90, churn và bảng cohort theo tuần">
      {({ viewData }, { freshness, refreshing }) => (
        <>
          <AnalyticsKpiGrid
            freshness={freshness}
            items={[
              { label: "Giữ chân D7", value: show(viewData.kpis.d7Retention, formatRate), change: viewData.kpis.d7Change },
              { label: "Giữ chân D30", value: show(viewData.kpis.d30Retention, formatRate), change: viewData.kpis.d30Change },
              { label: "Giữ chân D90", value: show(viewData.kpis.d90Retention, formatRate), change: viewData.kpis.d90Change },
              { label: "Churn 30 ngày", value: show(viewData.kpis.churn30d, formatRate), change: viewData.kpis.churnChange },
            ]}
          />
          <AnalyticsTable title="Cohort theo tuần" columns={columns} rows={viewData.rows} getRowId={(row, i) => `${row.cohortStart ?? "cohort"}-${i}`} isRefreshing={refreshing} />
        </>
      )}
    </AnalyticsReportPage>
  );
}
