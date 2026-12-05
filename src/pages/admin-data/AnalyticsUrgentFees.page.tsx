import type { AdminTableColumn } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, show } from "../../features/admin-data/analytics/analytics.format";
import { formatChange, formatCount, formatMinutes, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { UrgentFeesViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = UrgentFeesViewData["packages"][number];

const columns: AdminTableColumn<Row>[] = [
  { id: "name", header: "Gói ưu tiên", cell: (row) => row.name ?? "—" },
  { id: "fee", header: "Phí", align: "end", cell: (row) => formatMoney(row.fee) },
  { id: "bookings", header: "Lượt đặt 7 ngày", align: "end", cell: (row) => formatCount(row.bookings7d) },
  { id: "match", header: "Tỉ lệ ghép", align: "end", cell: (row) => formatRate(row.matchRate) },
  { id: "minutes", header: "Ghép TB", align: "end", cell: (row) => formatMinutes(row.meanMatchMinutes) },
  { id: "revenue", header: "Doanh thu phí ghi nhận", align: "end", cell: (row) => formatMoney(row.recognizedFeeRevenue) },
];

// AN-009 — Phí gấp (gói ưu tiên). Chỉ số đọc, không cấu hình giá ở đây.
export default function AnalyticsUrgentFeesPage() {
  return (
    <AnalyticsReportPage report="urgentFees" title="Phí gấp" description="Mức dùng gói ưu tiên, doanh thu phí và tốc độ ghép so với ca thường">
      {({ viewData }, { freshness, refreshing }) => {
        const { kpis } = viewData;
        const delta = formatChange(kpis.matchSpeedDeltaMinutes);
        return (
          <>
            <AnalyticsKpiGrid
              freshness={freshness}
              items={[
                { label: "Lượt đặt ưu tiên 7 ngày", value: show(kpis.priorityBookings7d, formatCount), change: kpis.bookingChange, note: kpis.adoptionPct === null ? undefined : `Tỉ lệ dùng: ${formatRate(kpis.adoptionPct)}` },
                { label: "Doanh thu phí ưu tiên", value: show(kpis.priorityFeeRevenue, formatMoney), change: kpis.revenueChange },
                { label: "Tỉ lệ ghép ưu tiên", value: show(kpis.priorityMatchRate, formatRate), note: kpis.normalMatchRate === null ? undefined : `Ca thường: ${formatRate(kpis.normalMatchRate)}` },
                { label: "Thời gian ghép ưu tiên TB", value: show(kpis.meanPriorityMatchMinutes, formatMinutes), note: delta ? `Chênh với ca thường: ${delta} phút` : undefined },
              ]}
            />
            <AnalyticsTable title="Theo gói" columns={columns} rows={viewData.packages} getRowId={(row, i) => row.packageVersionId ?? `row-${i}`} isRefreshing={refreshing} />
          </>
        );
      }}
    </AnalyticsReportPage>
  );
}
