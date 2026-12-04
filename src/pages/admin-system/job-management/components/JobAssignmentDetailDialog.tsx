import { useEffect, useRef, useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import type { JobAssignment, JobAssignmentWithdrawRequest } from "@/api/admin/contracts/job-management.schema";
import { AdminAsyncState, formatAdminDateTime } from "@/components/admin";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { getJobAssignmentUseCase, withdrawJobAssignmentUseCase } from "../usecases";
import type { JobMutationIntent } from "../models/job-mutation.model";
import { classifyMutationFailure, createJobMutationIntent, getMutationFailureMessage, isIdempotencyConflict } from "../models/job-mutation.model";
import { assignmentLabels } from "../models/job-management.model";
import { commandReasonSchema } from "../schemas/job-management.schema";

type Payload = JobAssignmentWithdrawRequest;
type Intent = JobMutationIntent<"WITHDRAW", Payload>;
const asApiError = (value: unknown) => value instanceof AdminApiError ? value : new AdminApiError("Không thể hoàn tất yêu cầu.", "network");

export function JobAssignmentDetailDialog({ assignmentId, jobId, open, actorScope, intent, onIntentChange, onUpdated, onApplied, onBlockingChange, onOpenChange }: {
  assignmentId: string | null;
  jobId: string;
  open: boolean;
  actorScope: string;
  intent: Intent | null;
  onIntentChange: (intent: Intent | null) => void;
  onUpdated: () => void;
  onApplied: (message: string) => void;
  onBlockingChange: (blocked: boolean) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const [assignment, setAssignment] = useState<JobAssignment | null>(null);
  const [loadError, setLoadError] = useState<AdminApiError | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<AdminApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [reconciled, setReconciled] = useState(false);
  const [blockedByKeyConflict, setBlockedByKeyConflict] = useState(false);
  const [now, setNow] = useState(0);
  const lock = useRef(false);
  const identity = isCurrentAuthorization(status, user) && user ? `${user.id}:${user.authSubject}:${user.sessionId}` : "";
  const canWithdraw = Boolean(identity && identity === actorScope && hasCapability("support.case.manage") && assignment?.source === "ADMIN" && assignment.state === "OFFERED");
  const canReplay = Boolean(intent && reconciled && canWithdraw && !blockedByKeyConflict && intent.actorScope === actorScope && intent.jobId === jobId && intent.assignmentId === assignmentId);
  const uncertain = Boolean(intent && !busy && !blockedByKeyConflict);

  useEffect(() => {
    if (!open || !assignmentId || !identity || identity !== actorScope) return;
    const controller = new AbortController();
    const targetId = assignmentId;
    const targetJob = jobId;
    const targetScope = actorScope;
    void getJobAssignmentUseCase(targetJob, targetId, controller.signal).then((result) => {
      const latest = useAuthStore.getState();
      const latestScope = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (controller.signal.aborted || latestScope !== targetScope || !latest.hasCapability("operations.dashboard.read")) return;
      setAssignment(result);
      setLoadError(null);
      if (intent) setReconciled(true);
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setLoadError(asApiError(cause)); });
    return () => controller.abort();
  }, [open, assignmentId, jobId, actorScope, identity, refresh, intent]);

  useEffect(() => {
    if (!open) return;
    const update = () => setNow(Date.now());
    const timeout = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 30_000);
    return () => { window.clearTimeout(timeout); window.clearInterval(interval); };
  }, [open]);

  const withdraw = async () => {
    if (lock.current || !assignmentId || !assignment || !canWithdraw) return;
    let payload: Payload;
    let requestIntent: Intent;
    let isReplay = false;
    if (intent) {
      if (!canReplay) return;
      payload = intent.payload;
      requestIntent = intent;
      isReplay = true;
    } else {
      const parsed = commandReasonSchema.safeParse(reason);
      if (!parsed.success) { setError(new AdminApiError(parsed.error.issues[0]?.message ?? "Lý do chưa hợp lệ.", "validation")); return; }
      const latest = useAuthStore.getState();
      const latestScope = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (latestScope !== actorScope || !latest.hasCapability("support.case.manage") || assignment.source !== "ADMIN" || assignment.state !== "OFFERED") return;
      if (assignment.expiresAt && Date.parse(assignment.expiresAt) <= Date.now()) {
        setError(new AdminApiError("Thời hạn phản hồi của đề nghị đã qua; không gửi lệnh thu hồi.", "validation"));
        return;
      }
      if (!latest.user) return;
      payload = Object.freeze({ expectedVersion: assignment.version, reason: parsed.data });
      requestIntent = createJobMutationIntent({ actorScope, actorId: latest.user.id, jobId, assignmentId, action: "WITHDRAW", reason: parsed.data, expectedVersion: assignment.version, key: crypto.randomUUID(), payload });
      onIntentChange(requestIntent);
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    onBlockingChange(true);
    try {
      const result = await withdrawJobAssignmentUseCase(jobId, assignmentId, payload, requestIntent.key);
      if (result.jobId !== jobId || result.id !== assignmentId || result.state !== "CANCELLED") throw new AdminApiError("Backend chưa xác nhận đúng việc thu hồi đề nghị.", "invalid-response");
      onIntentChange(null);
      setSuccess(true);
      onApplied("Backend đã xác nhận thu hồi đề nghị.");
      setReconciled(false);
      onUpdated();
    } catch (cause) {
      const failure = asApiError(cause);
      setError(failure);
      if (isIdempotencyConflict(failure)) { setBlockedByKeyConflict(true); onIntentChange(requestIntent); }
      else if (classifyMutationFailure(failure, isReplay) === "definitive") { onIntentChange(null); setReconciled(false); }
    } finally { lock.current = false; setBusy(false); onBlockingChange(false); }
  };

  const close = (next: boolean) => { if (!next && busy) return; onOpenChange(next); };
  const expires = assignment?.expiresAt ? Date.parse(assignment.expiresAt) : null;
  const expired = expires !== null && now > 0 && expires <= now;

  return <AdminDialog open={open && Boolean(assignmentId)} onOpenChange={close} dismissible={!busy} title="Trạng thái đề nghị nhận ca" description="Lời mời chỉ được rút lại khi chưa có phản hồi và còn hiệu lực.">
    {!assignmentId ? null : loadError && !assignment ? <AdminAsyncState kind="error" error={loadError} onRetry={() => setRefresh((value) => value + 1)} /> : !assignment ? <AdminAsyncState kind="loading" /> : <div className="space-y-4">
      {loadError && <AdminAsyncState kind="error" error={loadError} onRetry={() => setRefresh((value) => value + 1)} />}
      {success && <p role="status" className="rounded border border-[var(--admin-success)] p-3 text-sm">Backend đã xác nhận đề nghị được thu hồi.</p>}
      <dl className="grid gap-3 sm:grid-cols-2">{[["Trạng thái", assignmentLabels[assignment.state]], ["Nguồn", assignment.source === "ADMIN" ? "Quản trị" : "Hệ thống"], ["Ngày gửi", formatAdminDateTime(assignment.createdAt)], ["Hạn phản hồi", formatAdminDateTime(assignment.expiresAt)], ["Phiên bản", String(assignment.version)]].map(([label, value]) => <div key={label}><dt className="text-xs text-[var(--admin-muted)]">{label}</dt><dd className="text-sm font-medium">{value}</dd></div>)}</dl>
      {intent && <div className="space-y-2 rounded border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm"><p>Thu hồi đang chờ đối soát. Lý do, phiên bản và mã lệnh đang được giữ nguyên.</p><Button variant="outline" size="sm" disabled={busy} onClick={() => setRefresh((value) => value + 1)}>Đọc lại trạng thái đề nghị</Button><p>Đọc lại trạng thái không xác nhận lệnh cũ đã hay chưa được áp dụng.</p>{!canWithdraw && <p>Trạng thái hiện tại không cho phép gửi lại. Không tạo mã mới để vượt qua kết quả chưa xác định.</p>}</div>}
      {canWithdraw && !intent && <><label className="grid gap-1.5 text-sm">Lý do thu hồi<textarea className="min-h-20 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3" minLength={10} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label><p className="rounded border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm">Bạn đang xác nhận rút lại đề nghị của quản trị viên. Người lao động chưa phản hồi. {expired ? "Đề nghị đã hết hạn." : "Backend sẽ kiểm tra lại trạng thái và phiên bản."}</p></>}
      {error && <><AdminAsyncState kind="error" error={error} /><p role="alert" className="text-sm text-[var(--admin-warning)]">{uncertain ? getMutationFailureMessage(error) : "Lệnh chưa được xác nhận thành công."}</p></>}
      {blockedByKeyConflict && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">Backend báo mã lệnh đã gắn với nội dung khác. Không thể gửi lại hoặc tạo mã mới cho thao tác này; cần kiểm tra phía Backend.</p>}
      {canWithdraw && !intent && <Button variant="destructive" disabled={busy || expired} aria-busy={busy} onClick={() => void withdraw()}>{busy ? "Đang xử lý…" : "Xác nhận thu hồi"}</Button>}
      {intent && !blockedByKeyConflict && <Button disabled={busy || !canReplay} aria-busy={busy} onClick={() => void withdraw()}>{busy ? "Đang gửi…" : "Gửi lại đúng yêu cầu này"}</Button>}
    </div>}
  </AdminDialog>;
}
