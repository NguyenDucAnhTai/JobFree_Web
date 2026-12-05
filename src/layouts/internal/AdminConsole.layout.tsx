import { Outlet, useLocation } from "react-router-dom";
import { INTERNAL_ROLE } from "../../models";
import { AdminShell } from "../../components/admin/AdminShell";
import type { AdminShellNavigationGroup } from "../../components/admin/AdminShell";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { filterInternalMenuItems, type InternalMenuItem } from "./internal-menu.model";

export default function AdminConsoleLayout({ menuItems }: { menuItems: readonly InternalMenuItem[] }) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const logoutPending = useAuthStore((state) => state.status === "logging-out");
  const status = useAuthStore((state) => state.status);
  const location = useLocation();
  const visibleMenuItems = filterInternalMenuItems(menuItems, (capability) =>
    isCurrentAuthorization(status, user) && user.capabilities.includes(capability),
  );
  const groups: readonly AdminShellNavigationGroup[] = [...new Set(visibleMenuItems.map((item) => item.section ?? "Không gian làm việc"))].map((section) => ({
    id: section,
    label: section,
    items: visibleMenuItems.filter((item) => (item.section ?? "Không gian làm việc") === section).map((item) => ({ id: item.to, label: item.label, to: item.to, icon: item.icon })),
  }));
  const currentItem = visibleMenuItems.find((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));
  const roleLabel = user?.role === INTERNAL_ROLE.ADMIN_DATA
    ? "Quản trị dữ liệu"
    : user?.role === INTERNAL_ROLE.ADMIN_SYSTEM
      ? "Quản trị hệ thống"
      : "Quản trị viên";
  const breadcrumbs = [
    { label: roleLabel, to: visibleMenuItems[0]?.to },
    { label: currentItem?.label ?? "Trang không tìm thấy" },
  ];

  return (
    <AdminShell
      groups={groups}
      account={{ displayName: user?.name || "Tài khoản Admin", secondaryLabel: roleLabel }}
      breadcrumbs={breadcrumbs}
      onLogout={() => void logout()}
      logoutPending={logoutPending}
    >
      <Outlet />
    </AdminShell>
  );
}
