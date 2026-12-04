import { Button } from "@/components/ui/button";
import { AdminSearchInput, AdminSelectFilter } from "@/components/admin/AdminFilterBar";

type Option = { value: string; label: string };

export function JobFilters({
  searchInput, onSearchChange, serviceId, onServiceChange, regionId, onRegionChange,
  riskOnly, onRiskOnlyChange, pageSize, onPageSizeChange, services, regions, onClear,
}: {
  searchInput: string;
  onSearchChange: (value: string) => void;
  serviceId: string;
  onServiceChange: (value: string) => void;
  regionId: string;
  onRegionChange: (value: string) => void;
  riskOnly: boolean;
  onRiskOnlyChange: (value: boolean) => void;
  pageSize: number;
  onPageSizeChange: (value: number) => void;
  services: readonly Option[];
  regions: readonly Option[];
  onClear: () => void;
}) {
  const hasFilters = Boolean(searchInput || serviceId || regionId || riskOnly);
  return <div className="space-y-2">
    <div className="flex flex-col gap-3 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 sm:flex-row sm:flex-wrap sm:items-end">
      <AdminSearchInput label="Tìm ca làm" value={searchInput} maxLength={100} onChange={(event) => onSearchChange(event.target.value)} placeholder="Mã ca hoặc tên ca" />
      <AdminSelectFilter label="Dịch vụ" value={serviceId} onChange={onServiceChange} options={[{ value: "", label: "Tất cả dịch vụ" }, ...services]} />
      <AdminSelectFilter label="Khu vực" value={regionId} onChange={onRegionChange} options={[{ value: "", label: "Tất cả khu vực" }, ...regions]} />
      <label className="flex min-h-9 items-center gap-2 text-sm text-[var(--admin-foreground)]"><input type="checkbox" checked={riskOnly} onChange={(event) => onRiskOnlyChange(event.target.checked)} />Chỉ ca có cảnh báo</label>
      <AdminSelectFilter label="Số dòng" value={String(pageSize)} onChange={(value) => onPageSizeChange(Number(value))} options={[20, 50, 100].map((size) => ({ value: String(size), label: `${size} dòng` }))} />
      {hasFilters && <Button variant="ghost" size="sm" onClick={onClear}>Xóa bộ lọc</Button>}
    </div>
  </div>;
}
