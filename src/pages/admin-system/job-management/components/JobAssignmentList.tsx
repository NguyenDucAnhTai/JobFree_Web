import type { JobAssignment } from "@/api/admin/contracts/job-management.schema";
import { AdminAsyncState, formatAdminDateTime } from "@/components/admin";
import type { AdminApiError } from "@/api/admin/adminApiClient";
import { Button } from "@/components/ui/button";
import { assignmentLabels } from "../models/job-management.model";

export function JobAssignmentList({ assignments, error, onOpen, onRetry }: {
  assignments: readonly JobAssignment[];
  error: AdminApiError | null;
  onOpen: (assignment: JobAssignment) => void;
  onRetry: () => void;
}) {
  return <section aria-labelledby="job-assignments-heading" className="space-y-3">
    <h2 id="job-assignments-heading" className="text-base font-semibold">Đề nghị nhận ca</h2>
    {error ? <AdminAsyncState kind="error" error={error} onRetry={onRetry} /> : assignments.length ? <ul className="divide-y rounded border border-[var(--admin-border)]">{assignments.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-3"><span className="text-sm">{assignmentLabels[item.state]} · {item.source === "ADMIN" ? "Đề nghị quản trị" : "Đề xuất hệ thống"} · {formatAdminDateTime(item.createdAt)}</span><Button size="sm" variant="outline" onClick={() => onOpen(item)}>Xem trạng thái đề nghị</Button></li>)}</ul> : <p className="text-sm text-[var(--admin-muted)]">Chưa có đề nghị nhận ca.</p>}
  </section>;
}
