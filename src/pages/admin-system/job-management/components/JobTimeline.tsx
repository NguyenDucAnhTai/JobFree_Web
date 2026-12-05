import type { JobEvent } from "@/api/admin/contracts/job-management.schema";
import type { AdminApiError } from "@/api/admin/adminApiClient";
import { AdminAsyncState, formatAdminDateTime } from "@/components/admin";
import { Button } from "@/components/ui/button";

export function JobTimeline({ events, hasMore, loadingMore, error, onLoadMore, onRetry }: {
  events: readonly JobEvent[];
  hasMore: boolean;
  loadingMore: boolean;
  error: AdminApiError | null;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  return <section aria-labelledby="job-history-heading" className="space-y-3 border-t border-[var(--admin-border)] pt-4">
    <h2 id="job-history-heading" className="text-base font-semibold">Lịch sử hoạt động</h2>
    {error ? <AdminAsyncState kind="error" error={error} onRetry={onRetry} /> : events.length ? <ol className="space-y-3">{events.map((event) => <li key={event.id} className="border-l-2 border-[var(--admin-primary)] pl-3"><p className="text-sm font-medium">{event.description || "Cập nhật ca làm"}</p><p className="text-xs text-[var(--admin-muted)]">{formatAdminDateTime(event.occurredAt)}{event.actor ? ` · ${event.actor.displayName}` : ""}</p></li>)}</ol> : <p className="text-sm text-[var(--admin-muted)]">Chưa có hoạt động để hiển thị.</p>}
    {hasMore && !error && <Button variant="outline" size="sm" disabled={loadingMore} aria-busy={loadingMore} onClick={onLoadMore}>{loadingMore ? "Đang tải…" : "Tải hoạt động cũ hơn"}</Button>}
  </section>;
}
