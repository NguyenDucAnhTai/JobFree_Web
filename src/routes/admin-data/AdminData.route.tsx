import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";
import { adminDataMenu, AdminConsoleLayout } from "../../layouts";
import { INTERNAL_ROLE } from "../../models";
import { AuthGuard, RoleGuard } from "../guard";
import { ROUTER_URL } from "../router.const";

const AdminDataDashboardPage = lazy(
  () => import("../../pages/admin-data/AdminDataDashboard.page"),
);
const analyticsPages = [
  { path: ROUTER_URL.ADMIN_DATA.JOBS, Page: lazy(() => import("../../pages/admin-data/AnalyticsJobs.page")) },
  { path: ROUTER_URL.ADMIN_DATA.WORKERS, Page: lazy(() => import("../../pages/admin-data/AnalyticsWorkers.page")) },
  { path: ROUTER_URL.ADMIN_DATA.EMPLOYERS, Page: lazy(() => import("../../pages/admin-data/AnalyticsEmployers.page")) },
  { path: ROUTER_URL.ADMIN_DATA.RETENTION, Page: lazy(() => import("../../pages/admin-data/AnalyticsRetention.page")) },
  { path: ROUTER_URL.ADMIN_DATA.SUPPLY_DEMAND, Page: lazy(() => import("../../pages/admin-data/AnalyticsSupplyDemand.page")) },
  { path: ROUTER_URL.ADMIN_DATA.SERVICES, Page: lazy(() => import("../../pages/admin-data/AnalyticsServices.page")) },
  { path: ROUTER_URL.ADMIN_DATA.URGENT_FEES, Page: lazy(() => import("../../pages/admin-data/AnalyticsUrgentFees.page")) },
  { path: ROUTER_URL.ADMIN_DATA.AREAS, Page: lazy(() => import("../../pages/admin-data/AnalyticsAreas.page")) },
  { path: ROUTER_URL.ADMIN_DATA.DISPUTES, Page: lazy(() => import("../../pages/admin-data/AnalyticsDisputes.page")) },
];

// Capability của mọi route AN-0xx (AnalyticsEndpoints.cs). Dashboard là trang đáp nên không chặn ở route:
// thiếu quyền thì AnalyticsReportPage không gọi API và hiển thị trạng thái "không có quyền".
const ANALYTICS_CAPABILITY = "operations.dashboard.read";

// Capability của mọi route EX-0xx (ExportEndpoints.cs): export và lịch báo cáo.
const EXPORT_CAPABILITY = "analytics_export.governed";
const exportPages = [
  { path: ROUTER_URL.ADMIN_DATA.EXPORTS, Page: lazy(() => import("../../pages/admin-data/AdminDataExports.page")) },
  { path: ROUTER_URL.ADMIN_DATA.REPORTS, Page: lazy(() => import("../../pages/admin-data/AdminDataReports.page")) },
];

export default function AdminDataRoute() {
  return (
    <Route element={<AuthGuard />}>
      <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_DATA]} />}>
      <Route element={<AdminConsoleLayout menuItems={adminDataMenu} />}>
          <Route
            path={ROUTER_URL.ADMIN_DATA.ROOT}
            element={<Navigate replace to={ROUTER_URL.ADMIN_DATA.DASHBOARD} />}
          />
          <Route
            path={ROUTER_URL.ADMIN_DATA.DASHBOARD}
            element={<AdminDataDashboardPage />}
          />
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_DATA]} requiredCapability={ANALYTICS_CAPABILITY} />}>
            {analyticsPages.map(({ path, Page }) => (
              <Route key={path} path={path} element={<Page />} />
            ))}
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_DATA]} requiredCapability={EXPORT_CAPABILITY} />}>
            {exportPages.map(({ path, Page }) => (
              <Route key={path} path={path} element={<Page />} />
            ))}
          </Route>
        </Route>
      </Route>
    </Route>
  );
}
