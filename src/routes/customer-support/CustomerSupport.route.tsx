import { lazy } from "react";
import { Navigate, Route } from "react-router-dom";
import { customerSupportMenu, InternalLayout } from "../../layouts";
import { INTERNAL_ROLE } from "../../models";
import { AuthGuard, RoleGuard } from "../guard";
import { ROUTER_URL } from "../router.const";

const CustomerSupportDashboardPage = lazy(
  () => import("../../pages/customer-support/CustomerSupportDashboard.page"),
);
const IdentityReviewPage = lazy(
  () => import("../../pages/customer-support/identity-review/IdentityReview.page"),
);
const CaseManagementPage = lazy(
  () => import("../../pages/customer-support/case-management/CaseManagement.page"),
);

export default function CustomerSupportRoute() {
  return (
    <Route element={<AuthGuard />}>
      <Route element={<RoleGuard roles={[INTERNAL_ROLE.CUSTOMER_SUPPORT]} />}>
        <Route element={<InternalLayout menuItems={customerSupportMenu} />}>
          <Route
            path={ROUTER_URL.CUSTOMER_SUPPORT.ROOT}
            element={
              <Navigate replace to={ROUTER_URL.CUSTOMER_SUPPORT.DASHBOARD} />
            }
          />
          <Route
            path={ROUTER_URL.CUSTOMER_SUPPORT.DASHBOARD}
            element={<CustomerSupportDashboardPage />}
          />
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.CUSTOMER_SUPPORT]} requiredCapability="verification.review" />}>
            <Route path={ROUTER_URL.CUSTOMER_SUPPORT.IDENTITY_REVIEWS} element={<IdentityReviewPage />} />
          </Route>
          <Route element={<RoleGuard roles={[INTERNAL_ROLE.CUSTOMER_SUPPORT]} requiredCapability="support.case.manage" />}>
            <Route path={ROUTER_URL.CUSTOMER_SUPPORT.CASES} element={<CaseManagementPage />} />
          </Route>
        </Route>
      </Route>
    </Route>
  );
}
