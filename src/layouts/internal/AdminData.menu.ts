import { createElement } from "react";
import { AlertTriangle, BriefcaseBusiness, CalendarClock, FileDown, Building2, ChartNoAxesCombined, Layers, MapPinned, Repeat, Scale, UserRound, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ROUTER_URL } from "@/routes/router.const";
import type { InternalMenuItem } from "./internal-menu.model";

// Capability của các route AN-0xx ở Admin backend.
const ANALYTICS_CAPABILITY = "operations.dashboard.read";
// Capability của các route EX-0xx (export, lịch báo cáo).
const EXPORT_CAPABILITY = "analytics_export.governed";

function icon(component: LucideIcon) {
  return createElement(component, { "aria-hidden": true, size: 17 });
}

// Thứ tự theo nhóm Figma: Hoạt động → Người dùng → Dịch vụ & Khu vực.
// Không có mục Finance (Doanh thu, Thanh toán, Đối soát, PayOS): quản lý riêng.
export const adminDataMenu: InternalMenuItem[] = [
<<<<<<< HEAD
  {
    label: "Tổng quan dữ liệu",
    section: "Dữ liệu",
    to: ROUTER_URL.ADMIN_DATA.DASHBOARD,
    icon: createElement(ChartNoAxesCombined, { "aria-hidden": true, size: 17 }),
  },
=======
  { label: "Tổng quan dữ liệu", to: ROUTER_URL.ADMIN_DATA.DASHBOARD, icon: icon(ChartNoAxesCombined) },
  { label: "Ca làm", to: ROUTER_URL.ADMIN_DATA.JOBS, icon: icon(BriefcaseBusiness), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Cung & cầu", to: ROUTER_URL.ADMIN_DATA.SUPPLY_DEMAND, icon: icon(Scale), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Hủy & tranh chấp", to: ROUTER_URL.ADMIN_DATA.DISPUTES, icon: icon(AlertTriangle), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Worker", to: ROUTER_URL.ADMIN_DATA.WORKERS, icon: icon(UserRound), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Employer", to: ROUTER_URL.ADMIN_DATA.EMPLOYERS, icon: icon(Building2), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Giữ chân", to: ROUTER_URL.ADMIN_DATA.RETENTION, icon: icon(Repeat), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Dịch vụ", to: ROUTER_URL.ADMIN_DATA.SERVICES, icon: icon(Layers), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Phí gấp", to: ROUTER_URL.ADMIN_DATA.URGENT_FEES, icon: icon(Zap), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Khu vực", to: ROUTER_URL.ADMIN_DATA.AREAS, icon: icon(MapPinned), requiredCapability: ANALYTICS_CAPABILITY },
  { label: "Xuất dữ liệu", to: ROUTER_URL.ADMIN_DATA.EXPORTS, icon: icon(FileDown), requiredCapability: EXPORT_CAPABILITY },
  { label: "Báo cáo & lịch", to: ROUTER_URL.ADMIN_DATA.REPORTS, icon: icon(CalendarClock), requiredCapability: EXPORT_CAPABILITY },
>>>>>>> 18286f01047d422ffd1869da091d9e9765e6aed2
];
