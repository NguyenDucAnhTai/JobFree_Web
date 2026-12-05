import { Eye } from "lucide-react";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import type { AdminTableColumn } from "@/components/admin/AdminDataTable";
import { Button } from "@/components/ui/button";
import { catalogBusinessDateLabel } from "./catalog-date";

export type CatalogRow = { id: string; version: number; name: string; state: string; effectiveFrom?: string; effectiveTo?: string | null };
const states: Record<string, string> = { draft: "Bản nháp", scheduled: "Đã lên lịch", active: "Đang hiệu lực", inactive: "Ngừng hiệu lực", superseded: "Đã thay thế", archived: "Đã lưu trữ" };
export function CatalogItemsTable({ rows, onSelect, caption }: { rows: readonly CatalogRow[]; onSelect: (row: CatalogRow) => void; caption: string }) {
  const columns: AdminTableColumn<CatalogRow>[] = [
    { id: "name", header: "Tên", cell: (row) => <span className="font-medium">{row.name}</span> },
    { id: "version", header: "Phiên bản", align: "end", cell: (row) => <span className="tabular-nums">v{row.version}</span> },
    { id: "state", header: "Trạng thái", cell: (row) => states[row.state.toLowerCase()] ?? row.state },
    { id: "effectiveFrom", header: "Hiệu lực từ", cell: (row) => row.effectiveFrom ? catalogBusinessDateLabel(row.effectiveFrom) : "—" },
    { id: "effectiveTo", header: "Đến", cell: (row) => row.effectiveTo ? catalogBusinessDateLabel(row.effectiveTo) : "Không giới hạn" },
  ];
  return <AdminDataTable caption={caption} columns={columns} rows={rows} getRowId={(row) => row.id} renderRowActions={(row) => <Button variant="outline" size="sm" onClick={() => onSelect(row)}><Eye aria-hidden="true" size={15} />Xem chi tiết</Button>} />;
}
