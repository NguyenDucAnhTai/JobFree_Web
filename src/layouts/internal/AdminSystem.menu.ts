import { createElement } from "react";
import { Settings2, ShieldCheck } from "lucide-react";
import { ROUTER_URL } from "../../routes";
import type { InternalMenuItem } from "./internal-menu.model";

export const adminSystemMenu: InternalMenuItem[] = [
  {
    label: "Tổng quan",
    to: ROUTER_URL.ADMIN_SYSTEM.DASHBOARD,
    icon: createElement(Settings2, { "aria-hidden": true, size: 17 }),
  },
  {
    label: "Xác minh danh tính",
    to: ROUTER_URL.ADMIN_SYSTEM.IDENTITY_REVIEWS,
    icon: createElement(ShieldCheck, { "aria-hidden": true, size: 17 }),
    requiredCapability: "verification.review",
  },
];
