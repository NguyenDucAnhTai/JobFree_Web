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
}

export default function RoleGuard({ roles, requiredCapability }: RoleGuardProps) {
  const { user, status, hasCapability } = useAuthStore();
  const access = resolveRoleGuardAccess({
    status,
    authorized: isCurrentAuthorization(status, user),
    userRole: user?.role ?? null,
    roles,
    capabilityRequired: Boolean(requiredCapability),
    capabilityAllowed: requiredCapability ? hasCapability(requiredCapability) : true,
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
