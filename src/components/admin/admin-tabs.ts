export type AdminTabOption = { value: string; disabled?: boolean };

export function resolveAdminTabSelection(tabs: readonly AdminTabOption[], value: string) {
  return tabs.findIndex((tab) => tab.value === value && !tab.disabled);
}

export function getAdminTabStopIndex(tabs: readonly AdminTabOption[], selectedIndex: number) {
  return selectedIndex >= 0 ? selectedIndex : tabs.findIndex((tab) => !tab.disabled);
}

export function getAdminTabNavigationIndex(
  tabs: readonly AdminTabOption[],
  currentIndex: number,
  key: string,
) {
  if (tabs.length === 0) return -1;
  const step = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
  const start = currentIndex >= 0 && currentIndex < tabs.length ? currentIndex : step > 0 ? -1 : tabs.length;
  const indexes = step
    ? Array.from({ length: tabs.length }, (_, offset) => (start + step * (offset + 1) + tabs.length * 2) % tabs.length)
    : key === "Home"
      ? tabs.map((_, index) => index)
      : key === "End"
        ? tabs.map((_, index) => tabs.length - index - 1)
        : [];
  return indexes.find((index) => !tabs[index]?.disabled) ?? -1;
}
