import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { AdminApiError } from "@/api/admin/adminApiClient.ts";
import type { WorkerAvailabilitySnapshot, WorkerAvailabilityStreamEvent } from "@/api/admin/contracts/worker-availability.schema.ts";
import { AdminAsyncState, AdminDataTable, AdminPage, AdminPageContent, AdminPageHeader } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { INTERNAL_ROLE } from "@/models";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { getWorkerAvailability, subscribeWorkerAvailability } from "@/services/admin/worker-availability.service.ts";

type SnapshotEntry = { scope: string; data: WorkerAvailabilitySnapshot };
type StreamStatus = "idle" | "connecting" | "connected" | "syncing" | "stale" | "error" | "forbidden" | "authentication";
type RegionRow = WorkerAvailabilitySnapshot["regions"][number];

const statusCopy: Record<StreamStatus, string> = {
  idle: "Chưa kết nối",
  connecting: "Đang kết nối",
  connected: "Đang nhận dữ liệu",
  syncing: "Đang đồng bộ lại snapshot",
  stale: "Mất kết nối · dữ liệu gần nhất có thể đã cũ",
  error: "Không thể duy trì kết nối realtime",
  forbidden: "Phiên hiện tại không có quyền xem luồng dữ liệu",
  authentication: "Phiên đăng nhập cần được xác minh lại",
};

export default function LiveMonitorPage() {
  const authStatus = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const authorized = isCurrentAuthorization(authStatus, user) && user.role === INTERNAL_ROLE.ADMIN_SYSTEM && hasCapability("operations.dashboard.read");
  const scope = `${user?.authSubject ?? ""}:${user?.sessionId ?? ""}`;
  const [snapshotEntry, setSnapshotEntry] = useState<SnapshotEntry | null>(null);
  const [errorEntry, setErrorEntry] = useState<{ scope: string; error: AdminApiError } | null>(null);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>("idle");
  const [reload, setReload] = useState(0);
  const snapshotRef = useRef<SnapshotEntry | null>(null);
  const snapshot = snapshotEntry?.scope === scope ? snapshotEntry.data : null;
  const error = errorEntry?.scope === scope ? errorEntry.error : null;
  const loading = authorized && !snapshot && !error;

  useEffect(() => {
    if (!authorized) {
      snapshotRef.current = null;
      return;
    }
    const controller = new AbortController();
    let current = snapshotRef.current?.scope === scope ? snapshotRef.current.data : null;
    let minimumSequence = 0;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const publish = (data: WorkerAvailabilitySnapshot) => {
      if (controller.signal.aborted) return;
      current = data;
      const entry = { scope, data };
      snapshotRef.current = entry;
      setSnapshotEntry(entry);
      setErrorEntry(null);
    };
    const refreshAfterDelta = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        void getWorkerAvailability(controller.signal).then((data) => {
          if (controller.signal.aborted) return;
          if (data.sequence >= minimumSequence) {
            publish(data);
            setStreamStatus("connected");
          }
        }).catch((reason: unknown) => {
          if (controller.signal.aborted || (reason instanceof AdminApiError && reason.kind === "cancelled")) return;
          setStreamStatus("stale");
        });
      }, 250);
    };
    const handleEvent = (event: WorkerAvailabilityStreamEvent) => {
      if (event.event === "snapshot") {
        minimumSequence = event.data.sequence;
        publish(event.data);
        return;
      }
      if (event.event !== "delta" || !current) return;
      if (event.data.sequence < current.sequence) return;
      if (event.data.sequence > current.sequence + 1) {
        minimumSequence = Math.max(minimumSequence, event.data.sequence);
        setStreamStatus("syncing");
        refreshAfterDelta();
        return;
      }
      minimumSequence = Math.max(minimumSequence, event.data.sequence);
      const regions = current.regions.filter((region) => region.regionId !== event.data.regionId);
      regions.push({ regionId: event.data.regionId, availableWorkers: event.data.availableWorkers, busyWorkers: event.data.busyWorkers });
      publish({ ...current, sequence: event.data.sequence, regions });
      setStreamStatus("syncing");
      refreshAfterDelta();
    };

    void getWorkerAvailability(controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      minimumSequence = data.sequence;
      publish(data);
      return subscribeWorkerAvailability({
        signal: controller.signal,
        onEvent: handleEvent,
        onStatus: setStreamStatus,
      });
    }).catch((reason: unknown) => {
      if (controller.signal.aborted || (reason instanceof AdminApiError && reason.kind === "cancelled")) return;
      const apiError = reason instanceof AdminApiError
        ? reason
        : new AdminApiError("Không thể tải dữ liệu nguồn lực.", "invalid-response");
      setErrorEntry({ scope, error: apiError });
      setStreamStatus(apiError.status === 403 ? "forbidden" : apiError.status === 401 ? "authentication" : "error");
    });

    return () => {
      controller.abort();
      if (refreshTimer) clearTimeout(refreshTimer);
    };
  }, [authorized, scope, reload]);

  const columns = useMemo<readonly AdminTableColumn<RegionRow>[]>(() => [
    { id: "region", header: "Khu vực", cell: (row) => <code className="text-xs">{row.regionId}</code> },
    { id: "available", header: "Worker rảnh", align: "end", cell: (row) => <span className="tabular-nums font-semibold">{row.availableWorkers.toLocaleString("vi-VN")}</span> },
    { id: "busy", header: "Worker bận", align: "end", cell: (row) => <span className="tabular-nums">{row.busyWorkers.toLocaleString("vi-VN")}</span> },
  ], []);

  if (!authorized) return <AdminPage><AdminPageContent><AdminAsyncState kind="forbidden" /></AdminPageContent></AdminPage>;

  return <AdminPage><AdminPageContent>
    <AdminPageHeader title="Giám sát nguồn lực" description="Số lượng Worker rảnh và bận theo khu vực từ dữ liệu Backend." actions={<Button variant="outline" onClick={() => setReload((value) => value + 1)} disabled={loading} aria-busy={loading}><RotateCw aria-hidden="true" size={16} />Tải lại</Button>} />
    {loading && <AdminAsyncState kind="loading" />}
    {error && !snapshot && <AdminAsyncState kind="error" error={error} onRetry={() => { setErrorEntry(null); setReload((value) => value + 1); }} />}
    {error && snapshot && <p role="status" className="rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-3 text-sm">Không tải được snapshot mới. Đang giữ dữ liệu đã nhận trước đó.</p>}
    {snapshot && <>
      <section aria-label="Snapshot Worker" className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5"><h2 className="text-sm text-[var(--admin-muted)]">Tổng Worker rảnh</h2><p className="mt-2 text-3xl font-semibold tabular-nums">{snapshot.totalAvailable.toLocaleString("vi-VN")}</p></div>
        <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5"><h2 className="text-sm text-[var(--admin-muted)]">Độ mới của dữ liệu</h2><p className="mt-2 font-semibold">{snapshot.freshness === "FRESH" ? "Mới cập nhật" : snapshot.freshness === "STALE" ? "Dữ liệu có thể đã cũ" : "Chưa xác định"}</p><p className="mt-1 text-xs text-[var(--admin-muted)]">Snapshot Backend: <time dateTime={snapshot.asOf}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(snapshot.asOf))}</time></p></div>
      </section>
      <p role="status" className="text-sm text-[var(--admin-muted)]">{statusCopy[streamStatus]}{streamStatus === "connected" ? " · " : ""}{streamStatus === "connected" && `Mốc ${snapshot.sequence}`}</p>
      {streamStatus === "error" && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">Đã dừng thử kết nối tự động. Chọn “Tải lại” để đồng bộ lại.</p>}
      {streamStatus === "forbidden" && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">Quyền xem luồng đã bị từ chối; dữ liệu hiển thị có thể đã cũ.</p>}
      {streamStatus === "authentication" && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">Đang chờ hệ thống xác minh lại phiên đăng nhập.</p>}
      <section aria-label="Số lượng theo khu vực" className="space-y-3"><h2 className="text-lg font-semibold">Theo khu vực</h2><AdminDataTable caption="Số Worker theo khu vực" columns={columns} rows={snapshot.regions} getRowId={(row) => row.regionId} emptyKind="empty" /></section>
    </>}
  </AdminPageContent></AdminPage>;
}
