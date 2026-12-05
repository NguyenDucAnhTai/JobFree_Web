import type { ReactNode } from "react";

export interface InternalMenuItem {
  label: string;
  to: string;
  icon?: ReactNode;
  section?: string;
  requiredCapability?: string;
  requiredAnyCapability?: readonly string[];
}

export function filterInternalMenuItems(
  menuItems: readonly InternalMenuItem[],
  hasCapability: (capability: string) => boolean,
): InternalMenuItem[] {
  return menuItems.filter((item) => (!item.requiredCapability || hasCapability(item.requiredCapability)) && (!item.requiredAnyCapability || item.requiredAnyCapability.some(hasCapability)));
}
