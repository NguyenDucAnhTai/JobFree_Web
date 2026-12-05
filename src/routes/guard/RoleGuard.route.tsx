import { Navigate, Outlet } from "react-router-dom";
import type { InternalRole } from "../../models";
import LoadingLayout from "../../layouts/Loading.layout";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { ROUTER_URL } from "../router.const";
import { getDashboardByRole } from "./role-redirect.util";
import { resolveRoleGuardAccess } from "./role-guard.util";

interface RoleGuardProps {
  roles: InternalRole[];
  requiredCapability?: string;
  requiredAnyCapability?: readonly string[];
}

export default function RoleGuard({ roles, requiredCapability, requiredAnyCapability }: RoleGuardProps) {
  const { user, status, hasCapability, hasAnyCapability } = useAuthStore();
  const access = resolveRoleGuardAccess({
    status,
    authorized: isCurrentAuthorization(status, user),
    userRole: user?.role ?? null,
    roles,
    capabilityRequired: Boolean(requiredCapability || requiredAnyCapability?.length),
    capabilityAllowed: requiredCapability ? hasCapability(requiredCapability) : requiredAnyCapability ? hasAnyCapability(requiredAnyCapability) : true,
  });

  if (access === "pending") {
    return <LoadingLayout />;
  }

  if (access === "unauthenticated") {
    return <Navigate replace to={ROUTER_URL.AUTH.LOGIN} />;
  }

  if (access === "wrong-portal" || access === "forbidden") {
    return user
      ? <Navigate replace to={getDashboardByRole(user.role)} />
      : <Navigate replace to={ROUTER_URL.AUTH.LOGIN} />;
  }

  return <Outlet />;
}
