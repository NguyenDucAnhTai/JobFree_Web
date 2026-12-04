import { createElement } from "react";
import { ShieldCheck } from "lucide-react";
import { ROUTER_URL } from "../../routes";
import type { InternalMenuItem } from "./internal-menu.model";

export const customerSupportMenu: InternalMenuItem[] = [
  {
    label: "Dashboard",
    to: ROUTER_URL.CUSTOMER_SUPPORT.DASHBOARD,
  },
  {
    label: "Xác minh danh tính",
    to: ROUTER_URL.CUSTOMER_SUPPORT.IDENTITY_REVIEWS,
    icon: createElement(ShieldCheck, { "aria-hidden": true, size: 17 }),
    requiredCapability: "verification.review",
  },
];
