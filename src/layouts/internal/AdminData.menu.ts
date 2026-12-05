import { createElement } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { ROUTER_URL } from "@/routes/router.const";
import type { InternalMenuItem } from "./internal-menu.model";

export const adminDataMenu: InternalMenuItem[] = [
  {
    label: "Tổng quan dữ liệu",
    section: "Dữ liệu",
    to: ROUTER_URL.ADMIN_DATA.DASHBOARD,
    icon: createElement(ChartNoAxesCombined, { "aria-hidden": true, size: 17 }),
  },
];
