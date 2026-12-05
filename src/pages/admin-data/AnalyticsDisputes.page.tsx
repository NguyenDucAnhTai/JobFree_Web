import type { AdminTableColumn } from "../../components/admin";
import { formatAdminDate } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, show } from "../../features/admin-data/analytics/analytics.format";
import { formatChange, formatDecimal, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { DisputesViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = DisputesViewData["rows"][number];

// Chỉ đọc số liệu. Xử lý tranh chấp/hoàn tiền thuộc nghiệp vụ Job/Finance quản lý riêng: không có action ở đây.
const columns: AdminTableColumn<Row>[] = [
  { id: "created", header: "Ngày tạo", cell: (row) => row.createdDate ? formatAdminDate(row.createdDate) : "—" },
  { id: "employer", header: "Employer", cell: (row) => row.employerDisplay ?? "—" },
  { id: "reason", header: "Lý do", cell: (row) => row.reason ?? "—" },
  { id: "amount", header: "Số tiền yêu cầu", align: "end", cell: (row) => formatMoney(row.claimedAmount) },
  { id: "state", header: "Trạng thái", cell: (row) => row.disputeDisplayState ?? "—" },
];

function days(value: number): string {
  return `${formatDecimal(value)} ngày`;
}

// AN-011 — Hủy & tranh chấp.
export default function AnalyticsDisputesPage() {
  return (
    <AnalyticsReportPage report="disputes" title="Hủy & tranh chấp" description="Tỉ lệ hủy, tranh chấp, hoàn tiền và thời gian giải quyết">
      {({ viewData }, { freshness, refreshing }) => {
        const { kpis } = viewData;
        const resolutionDelta = formatChange(kpis.resolutionChangeDays);
        return (
          <>
            <AnalyticsKpiGrid
              freshness={freshness}
              items={[
                { label: "Tỉ lệ hủy", value: show(kpis.cancellationRate, formatRate), change: kpis.cancellationChange },
                { label: "Tỉ lệ tranh chấp", value: show(kpis.disputeRate, formatRate), change: kpis.disputeChange },
                { label: "Hoàn tiền 7 ngày", value: show(kpis.refundPaid7d, formatMoney), change: kpis.refundChange },
                { label: "Thời gian giải quyết TB", value: show(kpis.meanResolutionDays, days), note: resolutionDelta ? `Thay đổi: ${resolutionDelta} ngày` : undefined },
              ]}
            />
            <AnalyticsTable title="Tranh chấp gần đây" columns={columns} rows={viewData.rows} getRowId={(row, i) => `${row.jobId ?? "dispute"}-${i}`} isRefreshing={refreshing} />
          </>
        );
      }}
    </AnalyticsReportPage>
  );
}
