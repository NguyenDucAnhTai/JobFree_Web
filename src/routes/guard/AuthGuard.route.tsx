import { Navigate, Outlet, useLocation } from "react-router-dom";
import LoadingLayout from "../../layouts/Loading.layout";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { ROUTER_URL } from "../router.const";

export default function AuthGuard() {
  const { user, status, isInitialized } = useAuthStore();
  const location = useLocation();

  if (!isInitialized || ["initializing", "authenticating", "verifying-login", "verifying-session", "logging-out"].includes(status)) {
    return <LoadingLayout />;
  }

  if (!isCurrentAuthorization(status, user)) {
    return (
      <Navigate
        replace
        to={ROUTER_URL.AUTH.LOGIN}
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
