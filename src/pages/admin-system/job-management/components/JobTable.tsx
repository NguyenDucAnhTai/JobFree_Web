import { AdminAsyncState, AdminDataTable, AdminPagination, AdminTableSkeleton, type AdminTableColumn } from "@/components/admin";
import type { JobItem } from "@/api/admin/contracts/job-management.schema";
import { Button } from "@/components/ui/button";
import type { AdminApiError } from "@/api/admin/adminApiClient";

export function JobTable({ rows, page, loading, refreshing, error, columns, onRetry, onPageChange, onOpen }: {
  rows: readonly JobItem[] | null;
  page: { page: number; pageSize: number; totalCount: number; totalPages: number } | null;
  loading: boolean;
  refreshing: boolean;
  error: AdminApiError | null;
  columns: readonly AdminTableColumn<JobItem>[];
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onOpen: (item: JobItem) => void;
}) {
  if (loading && !rows) return <AdminTableSkeleton columns={8} rows={6} />;
  if (error) return <AdminAsyncState kind="error" error={error} onRetry={onRetry} />;
  if (!rows || !page) return null;
  return <section aria-label="Danh sách ca làm" className="space-y-4">
    <AdminDataTable caption="Danh sách ca làm" columns={columns} rows={rows} getRowId={(item) => item.id} emptyKind={rows.length ? "empty" : "no-results"} isRefreshing={refreshing} renderRowActions={(item) => <Button variant="outline" size="sm" onClick={() => onOpen(item)}>Xem chi tiết ca</Button>} />
    <AdminPagination kind="numbered" page={page} onPageChange={onPageChange} />
  </section>;
}
