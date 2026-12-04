import type { JobItem } from "@/api/admin/contracts/job-management.schema";
import { formatAdminDateTime, formatAdminMoney, type AdminTableColumn } from "@/components/admin";
import { Badge } from "@/components/ui/admin-controls";
import { fundsLabels, jobStateLabels, paymentLabels } from "./job-management.model";

export function getJobTableColumns(): readonly AdminTableColumn<JobItem>[] {
  return [
    { id: "job", header: "Ca làm", cell: (item) => <div className="min-w-44"><p className="font-semibold">{item.title}</p><p className="text-xs text-[var(--admin-muted)]">{item.code}</p></div> },
    { id: "employer", header: "Nhà tuyển dụng", cell: (item) => item.employer.displayName },
    { id: "service", header: "Dịch vụ · khu vực", cell: (item) => <span>{item.service.label}<span className="text-[var(--admin-muted)]"> · {item.region.label}</span></span> },
    { id: "schedule", header: "Thời gian", cell: (item) => <span className="whitespace-nowrap">{formatAdminDateTime(item.startsAt)}<br /><span className="text-xs text-[var(--admin-muted)]">đến {formatAdminDateTime(item.endsAt)}</span></span> },
    { id: "workers", header: "Người lao động", align: "center", cell: (item) => `${item.assignedWorkers}/${item.requiredWorkers}` },
    { id: "state", header: "Trạng thái ca", cell: (item) => <Badge variant={item.jobState === "DISPUTED" ? "danger" : item.jobState === "COMPLETED_CONFIRMED" ? "success" : "default"}>{jobStateLabels[item.jobState]}</Badge> },
    { id: "rails", header: "Thanh toán · quỹ", cell: (item) => <div className="grid gap-1 text-xs"><span>Thanh toán: {paymentLabels[item.paymentState]}</span><span>Quỹ: {fundsLabels[item.fundsState]}</span></div> },
    { id: "total", header: "Tổng chi phí nhà tuyển dụng", align: "end", cell: (item) => formatAdminMoney(item.employerTotal).text },
  ];
}
