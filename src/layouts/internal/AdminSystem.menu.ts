import { createElement } from "react";
import { BriefcaseBusiness, Headset, Settings2, ShieldCheck, UsersRound, WalletCards } from "lucide-react";
import { ROUTER_URL } from "../../routes";
import type { InternalMenuItem } from "./internal-menu.model";

export const adminSystemMenu: InternalMenuItem[] = [
  {
    label: "Tổng quan",
    to: ROUTER_URL.ADMIN_SYSTEM.DASHBOARD,
    icon: createElement(Settings2, { "aria-hidden": true, size: 17 }),
  },
  {
    label: "Người dùng",
    to: ROUTER_URL.ADMIN_SYSTEM.USERS,
    icon: createElement(UsersRound, { "aria-hidden": true, size: 17 }),
    requiredCapability: "identity.masked.read",
  },
  {
    label: "Xác minh danh tính",
    to: ROUTER_URL.ADMIN_SYSTEM.IDENTITY_REVIEWS,
    icon: createElement(ShieldCheck, { "aria-hidden": true, size: 17 }),
    requiredCapability: "verification.review",
  },
  {
    label: "Ca làm",
    to: ROUTER_URL.ADMIN_SYSTEM.JOBS,
    icon: createElement(BriefcaseBusiness, { "aria-hidden": true, size: 17 }),
    requiredCapability: "operations.dashboard.read",
  },
  {
    label: "Vụ việc & hỗ trợ",
    to: ROUTER_URL.ADMIN_SYSTEM.CASES,
    icon: createElement(Headset, { "aria-hidden": true, size: 17 }),
    requiredCapability: "support.case.manage",
  },
  {
    label: "Tài chính",
    to: ROUTER_URL.ADMIN_SYSTEM.FINANCE,
    icon: createElement(WalletCards, { "aria-hidden": true, size: 17 }),
    requiredAnyCapability: ["payment.reconcile", "refund.execute", "payout.execute", "cash_receivable.reconcile", "settlement.deterministic.execute"],
  },
];
