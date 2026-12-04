import { Navigate, Outlet } from "react-router-dom";
import LoadingLayout from "../../layouts/Loading.layout";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { getDashboardByRole } from "./role-redirect.util";
import { keepGuestContentMounted } from "./guest-guard.util";

export default function GuestGuard() {
  const { user, status, isInitialized } = useAuthStore();

  if (keepGuestContentMounted(status)) return <Outlet />;

  if (!isInitialized || ["initializing", "verifying-session", "logging-out"].includes(status)) {
    return <LoadingLayout />;
  }

  if (isCurrentAuthorization(status, user)) {
    return <Navigate replace to={getDashboardByRole(user.role)} />;
  }

  return <Outlet />;
}
