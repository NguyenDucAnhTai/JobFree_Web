import { AdminAsyncState } from "@/components/admin";
import type { AdminApiError } from "@/api/admin/adminApiClient";
import { Button } from "@/components/ui/button";
import type { CaseEvent } from "@/api/admin/contracts/case-management.schema";
import { caseEventLabel } from "../models/case-management.model";

export function CaseTimeline({ events, loading, error, nextCursor, loadingMore, onRetry, onLoadMore }: { events: CaseEvent[]; loading: boolean; error: AdminApiError | null; nextCursor: string | null; loadingMore: boolean; onRetry: () => void; onLoadMore: () => void }) {
  return <section className="space-y-3"><h2 className="font-semibold">Lịch sử</h2>{loading ? <p role="status" className="text-sm text-[var(--admin-muted)]">Đang tải lịch sử…</p> : error ? <AdminAsyncState kind="error" error={error} onRetry={onRetry} /> : events.length ? events.map((event) => <article key={event.id} className="border-l-2 border-[var(--admin-primary)] pl-3"><p className="text-sm font-medium">{caseEventLabel(event.eventType)}</p><p className="text-sm">{event.description}</p><p className="text-xs text-[var(--admin-muted)]">{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.occurredAt))}{event.actor ? ` · ${event.actor.displayName}` : ""}</p></article>) : <p className="text-sm text-[var(--admin-muted)]">Chưa có sự kiện.</p>}{!loading && !error && nextCursor && <Button variant="outline" size="sm" disabled={loadingMore} onClick={onLoadMore}>{loadingMore ? "Đang tải…" : "Tải lịch sử tiếp"}</Button>}</section>;
}
