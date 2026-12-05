import { AdminAreaChart, AdminBarChart, AdminDonutChart, AdminSection, AdminSectionHeader } from "../../components/admin";
import type { AdminChartDatum } from "../../components/admin";
import { AnalyticsChart, AnalyticsKpiGrid, AnalyticsReportPage } from "../../features/admin-data/analytics/AnalyticsReportView";
import { formatMoney, moneyToNumber } from "../../features/admin-data/analytics/analytics.format";
import { formatCount, formatDecimal, formatRate } from "../../features/admin-data/analytics/analytics.query";

// AN-001 — khung Figma "Tổng quan dữ liệu". Chỉ hiển thị trường có trong OverviewViewData.
export default function AdminDataDashboardPage() {
  return (
    <AnalyticsReportPage report="overview" title="Tổng quan dữ liệu" description="GMV, ca làm, người dùng hoạt động và sức khỏe sàn">
      {({ viewData }, { freshness }) => {
        const { kpis, health } = viewData;
        const gmvSeries: AdminChartDatum[] = viewData.series.flatMap((point) => {
          const gmv = moneyToNumber(point.gmv);
          return point.date && gmv !== null ? [{ date: point.date, gmv }] : [];
        });
        const share: AdminChartDatum[] = viewData.serviceShare.flatMap((item) =>
          item.serviceName && item.sharePct !== null ? [{ service: item.serviceName, share: Math.round(item.sharePct * 1000) / 10 }] : []);
        const districts: AdminChartDatum[] = viewData.districts.flatMap((item) =>
          item.name && item.jobsPerWeek !== null ? [{ district: item.name, jobs: item.jobsPerWeek }] : []);
        return (
          <>
            <AnalyticsKpiGrid
              freshness={freshness}
              items={[
                { label: "GMV hôm nay", value: kpis.gmvToday ? formatMoney(kpis.gmvToday) : null, change: kpis.gmvChangeVs14dAverage, note: "so với trung bình 14 ngày" },
                { label: "Doanh thu ròng 14 ngày", value: kpis.netRevenue14d ? formatMoney(kpis.netRevenue14d) : null, change: kpis.revenueChange },
                { label: "Ca làm 14 ngày", value: kpis.jobs14d === null ? null : formatCount(kpis.jobs14d), change: kpis.jobsChange, note: kpis.completedJobs14d === null ? undefined : `Hoàn thành: ${formatCount(kpis.completedJobs14d)}` },
                { label: "Employer hoạt động", value: kpis.activeEmployers === null ? null : formatCount(kpis.activeEmployers), change: kpis.employerChange },
                { label: "Worker hoạt động", value: kpis.activeWorkers === null ? null : formatCount(kpis.activeWorkers) },
              ]}
            />
            <div className="grid gap-6 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <AnalyticsChart title="GMV theo ngày" description="Tổng giá trị giao dịch (VND)" isEmpty={gmvSeries.length === 0}>
                  <AdminAreaChart title="GMV theo ngày" data={gmvSeries} xKey="date" yKey="gmv" seriesLabel="GMV" />
                </AnalyticsChart>
              </div>
              <AnalyticsChart title="Tỉ trọng theo dịch vụ" description="% GMV" isEmpty={share.length === 0}>
                <AdminDonutChart title="Tỉ trọng theo dịch vụ" data={share} nameKey="service" valueKey="share" />
              </AnalyticsChart>
            </div>
            <AdminSection>
              <AdminSectionHeader title="Sức khỏe sàn" />
              <AnalyticsKpiGrid
                freshness={freshness}
                items={[
                  { label: "Tỉ lệ hoàn thành", value: health.completionRate === null ? null : formatRate(health.completionRate), change: health.completionChange },
                  { label: "Tỉ lệ hủy", value: health.cancellationRate === null ? null : formatRate(health.cancellationRate), change: health.cancellationChange },
                  { label: "Tỉ lệ tranh chấp", value: health.disputeRate === null ? null : formatRate(health.disputeRate), change: health.disputeChange },
                  { label: "NPS Worker", value: health.workerNps === null ? null : formatDecimal(health.workerNps), change: health.workerNpsChange },
                  { label: "NPS Employer", value: health.employerNps === null ? null : formatDecimal(health.employerNps), change: health.employerNpsChange },
                ]}
              />
            </AdminSection>
            <AnalyticsChart title="Ca làm mỗi tuần theo quận" isEmpty={districts.length === 0}>
              <AdminBarChart title="Ca làm mỗi tuần theo quận" data={districts} xKey="district" yKey="jobs" seriesLabel="Ca làm / tuần" />
            </AnalyticsChart>
          </>
        );
      }}
    </AnalyticsReportPage>
  );
}
