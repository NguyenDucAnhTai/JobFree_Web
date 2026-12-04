import { AdminSelectFilter } from "@/components/admin/AdminFilterBar";
import { AdminTableToolbar } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { caseSeverities, caseSeverityLabels, caseTypes, caseTypeLabels } from "../models/case-management.model";

export function CaseFilters({ search, onSearch, type, onType, severity, onSeverity, pageSize, onPageSize, onReset }: { search: string; onSearch: (value: string) => void; type: string; onType: (value: string) => void; severity: string; onSeverity: (value: string) => void; pageSize: number; onPageSize: (value: number) => void; onReset: () => void }) {
  return <AdminTableToolbar label="Tìm kiếm và lọc vụ việc" actions={<Button variant="outline" onClick={onReset}>Xóa bộ lọc</Button>}>
    <label className="grid min-w-56 gap-1.5 text-xs font-medium text-[var(--admin-muted)]"><span>Tìm hồ sơ</span><Input type="search" value={search} maxLength={100} onChange={(event) => onSearch(event.target.value)} placeholder="Mã hoặc nội dung hồ sơ" /></label>
    <AdminSelectFilter label="Loại hồ sơ" value={type} onChange={onType} options={[{ value: "ALL", label: "Tất cả loại" }, ...caseTypes.map((item) => ({ value: item, label: caseTypeLabels[item] }))]} />
    <AdminSelectFilter label="Mức độ" value={severity} onChange={onSeverity} options={[{ value: "ALL", label: "Tất cả mức độ" }, ...caseSeverities.map((item) => ({ value: item, label: caseSeverityLabels[item] }))]} />
    <AdminSelectFilter label="Số hồ sơ" value={String(pageSize)} onChange={(value) => onPageSize(Number(value))} options={[{ value: "20", label: "20 mỗi trang" }, { value: "50", label: "50 mỗi trang" }, { value: "100", label: "100 mỗi trang" }]} />
  </AdminTableToolbar>;
}
