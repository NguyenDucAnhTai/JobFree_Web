import { createElement } from "react";
import { Activity, BriefcaseBusiness, Headset, Layers3, Settings2, ShieldCheck, SlidersHorizontal, UsersRound, WalletCards } from "lucide-react";
import { ROUTER_URL } from "../../routes";
import type { InternalMenuItem } from "./internal-menu.model";

export const adminSystemMenu: InternalMenuItem[] = [
  {
    label: "Tổng quan",
    section: "Tổng quan",
    to: ROUTER_URL.ADMIN_SYSTEM.DASHBOARD,
    icon: createElement(Settings2, { "aria-hidden": true, size: 17 }),
  },
  {
    label: "Người dùng",
    section: "Tài khoản & xác minh",
    to: ROUTER_URL.ADMIN_SYSTEM.USERS,
    icon: createElement(UsersRound, { "aria-hidden": true, size: 17 }),
    requiredCapability: "identity.masked.read",
  },
  {
    label: "Xác minh danh tính",
    section: "Tài khoản & xác minh",
    to: ROUTER_URL.ADMIN_SYSTEM.IDENTITY_REVIEWS,
    icon: createElement(ShieldCheck, { "aria-hidden": true, size: 17 }),
    requiredCapability: "verification.review",
  },
  {
    label: "Ca làm",
    section: "Vận hành",
    to: ROUTER_URL.ADMIN_SYSTEM.JOBS,
    icon: createElement(BriefcaseBusiness, { "aria-hidden": true, size: 17 }),
    requiredCapability: "operations.dashboard.read",
  },
  {
    label: "Giám sát nguồn lực",
    section: "Vận hành",
    to: ROUTER_URL.ADMIN_SYSTEM.LIVE_MONITOR,
    icon: createElement(Activity, { "aria-hidden": true, size: 17 }),
    requiredCapability: "operations.dashboard.read",
  },
  {
    label: "Vụ việc & hỗ trợ",
    section: "Vận hành",
    to: ROUTER_URL.ADMIN_SYSTEM.CASES,
    icon: createElement(Headset, { "aria-hidden": true, size: 17 }),
    requiredCapability: "support.case.manage",
  },
  {
    label: "Danh mục dịch vụ",
    section: "Danh mục & chính sách",
    to: ROUTER_URL.ADMIN_SYSTEM.SERVICE_CATEGORIES,
    icon: createElement(Layers3, { "aria-hidden": true, size: 17 }),
    requiredAnyCapability: ["catalog_pricing_priority.manage", "operations.dashboard.read"],
  },
  {
    label: "Chính sách nghiệp vụ",
    section: "Danh mục & chính sách",
    to: ROUTER_URL.ADMIN_SYSTEM.BUSINESS_POLICIES,
    icon: createElement(SlidersHorizontal, { "aria-hidden": true, size: 17 }),
    requiredAnyCapability: ["catalog_pricing_priority.manage", "operations.dashboard.read"],
  },
  {
    label: "Tài chính",
    section: "Tài chính",
    to: ROUTER_URL.ADMIN_SYSTEM.FINANCE,
    icon: createElement(WalletCards, { "aria-hidden": true, size: 17 }),
    requiredAnyCapability: ["payment.reconcile", "refund.execute", "payout.execute", "cash_receivable.reconcile", "settlement.deterministic.execute"],
  },
];
