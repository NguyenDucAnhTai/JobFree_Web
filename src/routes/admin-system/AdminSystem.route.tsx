import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";
import { adminSystemMenu, AdminConsoleLayout } from "../../layouts";
import { INTERNAL_ROLE } from "../../models";
import { AuthGuard, RoleGuard } from "../guard";
import { ROUTER_URL } from "../router.const";

const AdminSystemDashboardPage = lazy(
  () => import("../../pages/admin-system/AdminSystemDashboard.page"),
);
const IdentityReviewPage = lazy(
  () => import("../../pages/admin-system/identity-review/IdentityReview.page"),
);
const UserManagementPage = lazy(
  () => import("../../pages/admin-system/user-management/UserManagement.page"),
);
const JobManagementPage = lazy(
  () => import("../../pages/admin-system/job-management/JobManagement.page"),
);
const CaseManagementPage = lazy(
  () => import("../../pages/admin-system/case-management/CaseManagement.page"),
);
const FinancePage = lazy(() => import("../../pages/admin-system/finance/Finance.page"));
const ServiceCategoriesPage = lazy(() => import("../../pages/admin-system/service-categories/ServiceCategories.page"));
const BusinessPoliciesPage = lazy(() => import("../../pages/admin-system/business-policies/BusinessPolicies.page"));
const LiveMonitorPage = lazy(() => import("../../pages/admin-system/live-monitor/LiveMonitor.page"));

export default function AdminSystemRoute() {
  return (
    <Route element={<AuthGuard />}>
      <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} />}>
      <Route element={<AdminConsoleLayout menuItems={adminSystemMenu} />}>
          <Route
            path={ROUTER_URL.ADMIN_SYSTEM.ROOT}
            element={
              <Navigate replace to={ROUTER_URL.ADMIN_SYSTEM.DASHBOARD} />
            }
          />
          <Route
            path={ROUTER_URL.ADMIN_SYSTEM.DASHBOARD}
            element={<AdminSystemDashboardPage />}
          />
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredCapability="identity.masked.read" />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.USERS} element={<UserManagementPage />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredCapability="verification.review" />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.IDENTITY_REVIEWS} element={<IdentityReviewPage />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredCapability="operations.dashboard.read" />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.JOBS} element={<JobManagementPage />} />
            <Route path={ROUTER_URL.ADMIN_SYSTEM.LIVE_MONITOR} element={<LiveMonitorPage />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredCapability="support.case.manage" />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.CASES} element={<CaseManagementPage />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredAnyCapability={["payment.reconcile", "refund.execute", "payout.execute", "cash_receivable.reconcile", "settlement.deterministic.execute"]} />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.FINANCE} element={<FinancePage />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredAnyCapability={["catalog_pricing_priority.manage", "operations.dashboard.read"]} />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.SERVICE_CATEGORIES} element={<ServiceCategoriesPage />} />
            <Route path={ROUTER_URL.ADMIN_SYSTEM.BUSINESS_POLICIES} element={<BusinessPoliciesPage />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredCapability="payment.reconcile" />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.FINANCE_PAYMENTS} element={<Navigate replace to={`${ROUTER_URL.ADMIN_SYSTEM.FINANCE}?tab=payments`} />} />
            <Route path={ROUTER_URL.ADMIN_SYSTEM.FINANCE_TRANSACTIONS} element={<Navigate replace to={`${ROUTER_URL.ADMIN_SYSTEM.FINANCE}?tab=transactions`} />} />
            <Route path={ROUTER_URL.ADMIN_SYSTEM.FINANCE_RECONCILIATION} element={<Navigate replace to={`${ROUTER_URL.ADMIN_SYSTEM.FINANCE}?tab=reconciliation`} />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredAnyCapability={["refund.execute", "payout.execute"]} />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.FINANCE_REQUESTS} element={<Navigate replace to={`${ROUTER_URL.ADMIN_SYSTEM.FINANCE}?tab=requests`} />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredAnyCapability={["refund.execute", "payout.execute"]} />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.FINANCE_EXECUTIONS} element={<Navigate replace to={`${ROUTER_URL.ADMIN_SYSTEM.FINANCE}?tab=executions`} />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.ADMIN_SYSTEM]} requiredCapability="cash_receivable.reconcile" />}>
            <Route path={ROUTER_URL.ADMIN_SYSTEM.FINANCE_RECEIVABLES} element={<Navigate replace to={`${ROUTER_URL.ADMIN_SYSTEM.FINANCE}?tab=receivables`} />} />
          </Route>
        </Route>
      </Route>
    </Route>
  );
}
