import { useMemo } from "react";
import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import {
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type { ColumnDef, RowData, RowSelectionState, SortingState, ColumnVisibilityState } from "@tanstack/react-table";
import { Checkbox } from "../ui/admin-controls";
import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from "../ui/table";
import { AdminAsyncState } from "./AdminAsyncState";
import { canHideAdminColumn, getVisibleAdminColumns } from "./admin-column-visibility";

export interface AdminTableColumn<TRow> {
  id: string;
  header: ReactNode;
  cell: (row: TRow) => ReactNode;
  align?: "start" | "center" | "end";
  sortKey?: string;
  hideable?: boolean;
}

export interface AdminSorting {
  key: string;
  direction: "asc" | "desc";
}

const adminTableFeatures = tableFeatures({ columnVisibilityFeature, rowSelectionFeature, rowSortingFeature });
type AdminTableFeatures = typeof adminTableFeatures;

export function AdminRowActionMenu({ label = "Thao tác", children }: { label?: string; children: ReactNode }) {
  return <div role="group" aria-label={label} className="flex flex-wrap justify-end gap-2">{children}</div>;
}

export function AdminTableToolbar({ label = "Bộ lọc và thao tác bảng", children, actions }: { label?: string; children?: ReactNode; actions?: ReactNode }) {
  return <div role="group" aria-label={label} className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div className="flex min-w-0 flex-wrap items-end gap-3">{children}</div>{actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}</div>;
}

export function AdminDataTable<TRow extends RowData>({
  caption,
  columns,
  rows,
  getRowId,
  sorting,
  onSortingChange,
  isRefreshing = false,
  emptyKind = "empty",
  visibleColumnIds,
  onVisibleColumnIdsChange,
  renderRowActions,
  selectedRowIds = [],
  onRowSelectionChange,
}: {
  caption: string;
  columns: readonly AdminTableColumn<TRow>[];
  rows: readonly TRow[];
  getRowId: (row: TRow) => string;
  sorting?: AdminSorting;
  onSortingChange?: (sorting: AdminSorting) => void;
  isRefreshing?: boolean;
  emptyKind?: "empty" | "no-results";
  visibleColumnIds?: readonly string[];
  onVisibleColumnIdsChange?: (visibleColumnIds: readonly string[]) => void;
  renderRowActions?: (row: TRow) => ReactNode;
  selectedRowIds?: readonly string[];
  onRowSelectionChange?: (selectedRowIds: readonly string[]) => void;
}) {
  const data = useMemo(() => [...rows], [rows]);
  const tableColumns = useMemo<ColumnDef<AdminTableFeatures, TRow, unknown>[]>(() => columns.map((column) => ({
    id: column.id,
    header: () => column.header,
    cell: ({ row }) => column.cell(row.original),
    enableSorting: Boolean(column.sortKey && onSortingChange),
    enableHiding: Boolean(column.hideable),
  })), [columns, onSortingChange]) as ColumnDef<AdminTableFeatures, TRow, unknown>[];
  const sortingState = useMemo<SortingState>(() => sorting ? [{ id: columns.find((column) => column.sortKey === sorting.key)?.id ?? sorting.key, desc: sorting.direction === "desc" }] : [], [columns, sorting]);
  const columnVisibility = useMemo<ColumnVisibilityState>(() => Object.fromEntries(columns.filter((column) => column.hideable).map((column) => [column.id, visibleColumnIds === undefined || visibleColumnIds.includes(column.id)])), [columns, visibleColumnIds]);
  const rowSelection = useMemo<RowSelectionState>(() => Object.fromEntries(selectedRowIds.map((id) => [id, true])), [selectedRowIds]);
  const table = useTable<AdminTableFeatures, TRow>({
    features: adminTableFeatures,
    columns: tableColumns,
    data,
    getRowId: (row) => getRowId(row),
    enableRowSelection: Boolean(onRowSelectionChange),
    manualSorting: true,
    enableSortingRemoval: false,
    state: { sorting: sortingState, columnVisibility, rowSelection },
    onSortingChange: (updater) => {
      if (!onSortingChange) return;
      const next = typeof updater === "function" ? updater(sortingState) : updater;
      const sort = next[0];
      const column = sort && columns.find((item) => item.id === sort.id);
      if (sort && column?.sortKey) onSortingChange({ key: column.sortKey, direction: sort.desc ? "desc" : "asc" });
      else if (!sort && sorting) onSortingChange({ key: sorting.key, direction: sorting.direction === "asc" ? "desc" : "asc" });
    },
    onColumnVisibilityChange: (updater) => {
      if (!onVisibleColumnIdsChange) return;
      const next = typeof updater === "function" ? updater(columnVisibility) : updater;
      const requested = columns.filter((column) => column.hideable && next[column.id] !== false).map((column) => column.id);
      const safeVisible = getVisibleAdminColumns(columns, requested).filter((column) => column.hideable).map((column) => column.id);
      onVisibleColumnIdsChange(safeVisible);
    },
    onRowSelectionChange: (updater) => {
      if (!onRowSelectionChange) return;
      const next: RowSelectionState = typeof updater === "function" ? updater(rowSelection) : updater;
      onRowSelectionChange(Object.entries(next).filter(([, selected]) => selected).map(([id]) => id));
    },
  }, (state) => ({ sorting: state.sorting, columnVisibility: state.columnVisibility, rowSelection: state.rowSelection }));

  const shownColumns = getVisibleAdminColumns(columns, visibleColumnIds);
  if (rows.length === 0) return <AdminAsyncState kind={emptyKind} />;

  return <div className="space-y-2">
    <div className="flex min-h-8 items-center justify-between gap-3">
      {isRefreshing ? <p role="status" className="text-xs text-[var(--admin-muted)]">Đang cập nhật dữ liệu…</p> : <span />}
      {visibleColumnIds && onVisibleColumnIdsChange && columns.some((column) => column.hideable) && <details className="relative text-sm">
        <summary className="min-h-9 cursor-pointer list-none rounded-[var(--admin-radius-control)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)]">Cột hiển thị</summary>
        <fieldset className="absolute right-0 z-20 mt-1 grid min-w-48 gap-2 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 shadow-md"><legend className="sr-only">Chọn cột hiển thị</legend>
          {columns.filter((column) => column.hideable).map((column) => {
            const isVisible = shownColumns.some((shown) => shown.id === column.id);
            return <label key={column.id} className="flex items-center gap-2"><Checkbox checked={isVisible} disabled={isVisible && !canHideAdminColumn(columns, visibleColumnIds, column.id)} onCheckedChange={(checked) => onVisibleColumnIdsChange(checked ? [...new Set([...visibleColumnIds, column.id])] : visibleColumnIds.filter((id) => id !== column.id))} />{column.header}</label>;
          })}
        </fieldset>
      </details>}
    </div>
    <TableContainer className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)]">
      <Table aria-busy={isRefreshing}><caption className="sr-only">{caption}</caption>
        {table.getHeaderGroups().map((group) => <TableHeader key={group.id}><TableRow>
          {onRowSelectionChange && <TableHead scope="col" className="w-10"><Checkbox aria-label="Chọn tất cả các dòng hiện tại" checked={table.getIsAllPageRowsSelected()} onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)} /></TableHead>}
          {group.headers.map((header) => {
            const column = columns.find((item) => item.id === header.column.id);
            const direction = header.column.getIsSorted();
            const ariaSort = direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none";
            return <TableHead key={header.id} scope="col" aria-sort={column?.sortKey && onSortingChange ? ariaSort : undefined} className={column?.align === "end" ? "text-right" : column?.align === "center" ? "text-center" : ""}>
              {header.isPlaceholder ? null : header.column.getCanSort() ? <Button variant="ghost" size="sm" className="-ml-2" onClick={header.column.getToggleSortingHandler()}><table.FlexRender header={header} />{direction === "asc" ? <ArrowUp aria-hidden="true" size={14} /> : direction === "desc" ? <ArrowDown aria-hidden="true" size={14} /> : <ArrowUpDown aria-hidden="true" size={14} />}</Button> : <table.FlexRender header={header} />}
            </TableHead>;
          })}
          {renderRowActions && <TableHead scope="col" className="text-right">Thao tác</TableHead>}
        </TableRow></TableHeader>)}
        <TableBody>{table.getRowModel().rows.map((row) => <TableRow key={row.id}>
          {onRowSelectionChange && <TableCell className="w-10"><Checkbox aria-label={`Chọn dòng ${row.id}`} checked={row.getIsSelected()} onCheckedChange={(checked) => row.toggleSelected(checked)} /></TableCell>}
          {row.getVisibleCells().map((cell) => {
            const column = columns.find((item) => item.id === cell.column.id);
            return <TableCell key={cell.id} className={column?.align === "end" ? "text-right tabular-nums" : column?.align === "center" ? "text-center" : ""}><table.FlexRender cell={cell} /></TableCell>;
          })}
          {renderRowActions && <TableCell className="text-right">{renderRowActions(row.original)}</TableCell>}
        </TableRow>)}</TableBody>
      </Table>
    </TableContainer>
  </div>;
}
