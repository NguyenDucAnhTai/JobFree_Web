import type { AdminTableColumn } from "./AdminDataTable";

export function getVisibleAdminColumns<TRow>(
  columns: readonly AdminTableColumn<TRow>[],
  visibleColumnIds?: readonly string[],
) {
  const requestedIds = new Set(visibleColumnIds ?? columns.map((column) => column.id));
  const visible = columns.filter((column) => !column.hideable || requestedIds.has(column.id));
  if (visible.length > 0) return visible;
  return columns.slice(0, 1);
}

export function canHideAdminColumn<TRow>(
  columns: readonly AdminTableColumn<TRow>[],
  visibleColumnIds: readonly string[],
  columnId: string,
) {
  const column = columns.find((item) => item.id === columnId);
  if (!column?.hideable || !visibleColumnIds.includes(columnId)) return false;
  const visibleColumns = getVisibleAdminColumns(columns, visibleColumnIds);
  return visibleColumns.some((item) => item.id !== columnId);
}
