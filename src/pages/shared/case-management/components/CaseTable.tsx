import { useMemo } from "react";
import { AdminDataTable, type AdminTableColumn } from "@/components/admin";
import { Badge } from "@/components/ui/admin-controls";
import { Button } from "@/components/ui/button";
import type { CaseItem } from "@/api/admin/contracts/case-management.schema";
import { caseSeverityLabels, caseStateLabels, caseTypeLabels } from "../models/case-management.model";

export function CaseTable({ rows, refreshing, filtered, onOpen }: { rows: CaseItem[]; refreshing: boolean; filtered: boolean; onOpen: (item: CaseItem) => void }) {
  const columns = useMemo<readonly AdminTableColumn<CaseItem>[]>(() => [
    { id: "code", header: "Hồ sơ", cell: (item) => <span className="font-mono text-xs font-semibold">{item.code}</span> },
    { id: "subject", header: "Nội dung", cell: (item) => <span className="block min-w-48 max-w-[32rem] truncate font-medium" title={item.subject}>{item.subject}</span> },
    { id: "type", header: "Loại", cell: (item) => caseTypeLabels[item.type] ?? "Khác" },
    { id: "severity", header: "Mức độ", cell: (item) => <Badge variant={item.severity === "CRITICAL" ? "danger" : item.severity === "HIGH" ? "warning" : "outline"}>{caseSeverityLabels[item.severity]}</Badge> },
    { id: "state", header: "Trạng thái", cell: (item) => <Badge variant={item.state === "RESOLVED" ? "success" : item.state === "DISMISSED" ? "outline" : "info"}>{caseStateLabels[item.state]}</Badge> },
    { id: "assignee", header: "Người phụ trách", cell: (item) => item.assignee?.displayName ?? "Chưa phân công" },
    { id: "created", header: "Ngày tạo", cell: (item) => <time dateTime={item.createdAt}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</time> },
  ], []);
  return <AdminDataTable caption="Danh sách vụ việc" columns={columns} rows={rows} getRowId={(item) => item.id} isRefreshing={refreshing} emptyKind={filtered ? "no-results" : "empty"} renderRowActions={(item) => <Button variant="outline" size="sm" disabled={refreshing} onClick={() => onOpen(item)}>Xem chi tiết</Button>} />;
}
