import type { AdminTableColumn } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, show } from "../../features/admin-data/analytics/analytics.format";
import { formatCount, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { EmployersViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = EmployersViewData["rows"][number];

const columns: AdminTableColumn<Row>[] = [
  { id: "employer", header: "Employer (bí danh)", cell: (row) => row.employerPseudonym ?? "—" },
  { id: "jobs", header: "Ca 30 ngày", align: "end", cell: (row) => formatCount(row.jobs30d) },
  { id: "spend", header: "Chi tiêu 30 ngày", align: "end", cell: (row) => formatMoney(row.spend30d) },
  { id: "value", header: "Giá trị ca TB", align: "end", cell: (row) => formatMoney(row.meanJobValue) },
  { id: "region", header: "Khu vực chính", cell: (row) => row.primaryRegion ?? "—" },
];

// AN-005 — Phân tích Employer.
export default function AnalyticsEmployersPage() {
  return (
    <AnalyticsReportPage report="employers" title="Phân tích Employer" description="Employer hoạt động, employer mới, chi tiêu và đặt lại">
      {({ viewData }, { freshness, refreshing }) => (
        <>
          <AnalyticsKpiGrid
            freshness={freshness}
            items={[
              { label: "Employer hoạt động", value: show(viewData.kpis.activeEmployers, formatCount), change: viewData.kpis.activeChange },
              { label: "Employer mới 7 ngày", value: show(viewData.kpis.newEmployers7d, formatCount), change: viewData.kpis.newChange },
              { label: "Chi tiêu tháng TB", value: show(viewData.kpis.meanMonthlySpend, formatMoney), change: viewData.kpis.spendChange },
              { label: "Tỉ lệ đặt lại", value: show(viewData.kpis.repeatBookingRate, formatRate), change: viewData.kpis.repeatChange },
            ]}
          />
          <AnalyticsTable title="Employer nổi bật" columns={columns} rows={viewData.rows} getRowId={(row, i) => `${row.employerPseudonym ?? "employer"}-${i}`} isRefreshing={refreshing} />
        </>
      )}
    </AnalyticsReportPage>
  );
}
