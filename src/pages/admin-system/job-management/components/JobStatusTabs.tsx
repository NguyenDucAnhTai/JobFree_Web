import { Tabs } from "@/components/ui/admin-controls";
import type { JobTab } from "@/api/admin/contracts/job-management.schema";
import { jobTabs } from "../models/job-management.model";

export function JobStatusTabs({ value, onChange, counts, loading }: {
  value: JobTab;
  onChange: (value: JobTab) => void;
  counts: ReadonlyMap<JobTab, number | null>;
  loading: boolean;
}) {
  return <section aria-label="Phân nhóm ca làm" className="space-y-2">
    <Tabs label="Trạng thái ca làm" value={value} onValueChange={(next) => onChange(next as JobTab)} tabs={jobTabs.map((tab) => {
      const count = counts.get(tab.key);
      const label = `${tab.label} (${loading || count == null ? "—" : count.toLocaleString("vi-VN")})`;
      return { value: tab.key, label, content: <span className="sr-only">Danh sách: {tab.label}</span> };
    })} />
    <p className="text-xs text-[var(--admin-muted)]">Số lượng theo tab không tính riêng bộ lọc cảnh báo.</p>
  </section>;
}
