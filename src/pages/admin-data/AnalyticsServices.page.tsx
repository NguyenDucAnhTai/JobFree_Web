import type { AdminTableColumn } from "../../components/admin";
import { AnalyticsKpiGrid, AnalyticsReportPage, AnalyticsTable } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, show } from "../../features/admin-data/analytics/analytics.format";
import { formatChange, formatCount, formatDecimal, formatRate } from "../../features/admin-data/analytics/analytics.query";
import type { ServicesViewData } from "../../features/admin-data/analytics/analytics.schema";

type Row = ServicesViewData["rows"][number];

const columns: AdminTableColumn<Row>[] = [
  { id: "service", header: "Dịch vụ", cell: (row) => row.serviceName ?? "—" },
  { id: "group", header: "Nhóm ngành", cell: (row) => row.industryGroup ?? "—" },
  { id: "bookings", header: "Lượt đặt 30 ngày", align: "end", cell: (row) => formatCount(row.bookings30d) },
  { id: "gmv", header: "GMV 30 ngày", align: "end", cell: (row) => formatMoney(row.gmv30d) },
  { id: "rating", header: "Đánh giá TB", align: "end", cell: (row) => formatDecimal(row.ratingAverage) },
  // growthPct: hợp đồng chưa ghi đơn vị (ALIGN-AN-003) nên hiển thị nguyên giá trị có dấu.
  { id: "growth", header: "Tăng trưởng", align: "end", cell: (row) => formatChange(row.growthPct) ?? "—" },
];

// AN-008 — Phân tích dịch vụ.
export default function AnalyticsServicesPage() {
  return (
    <AnalyticsReportPage report="services" title="Phân tích dịch vụ" description="Dịch vụ hoạt động, lượt đặt, GMV và tỉ lệ đặt lại cùng dịch vụ">
      {({ viewData }, { freshness, refreshing }) => (
        <>
          <AnalyticsKpiGrid
            freshness={freshness}
            items={[
              { label: "Dịch vụ đang hoạt động", value: show(viewData.kpis.activeServiceCount, formatCount) },
              { label: "Lượt đặt 7 ngày", value: show(viewData.kpis.bookings7d, formatCount), change: viewData.kpis.bookingChange },
              { label: "GMV dịch vụ dẫn đầu", value: show(viewData.kpis.topServiceGmv, formatMoney), change: viewData.kpis.topGmvChange },
              { label: "Đặt lại cùng dịch vụ", value: show(viewData.kpis.sameServiceRepeatRate, formatRate), change: viewData.kpis.repeatChange },
            ]}
          />
          <AnalyticsTable title="Theo dịch vụ" columns={columns} rows={viewData.rows} getRowId={(row, i) => row.serviceVersionId ?? row.serviceId ?? `row-${i}`} isRefreshing={refreshing} />
        </>
      )}
    </AnalyticsReportPage>
  );
}
