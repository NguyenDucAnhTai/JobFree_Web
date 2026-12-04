import type { ReactNode } from "react";

export interface InternalMenuItem {
  label: string;
  to: string;
  icon?: ReactNode;
  requiredCapability?: string;
}

export function filterInternalMenuItems(
  menuItems: readonly InternalMenuItem[],
  hasCapability: (capability: string) => boolean,
): InternalMenuItem[] {
  return menuItems.filter((item) => !item.requiredCapability || hasCapability(item.requiredCapability));
}
