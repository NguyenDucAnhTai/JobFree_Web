import { useRef, useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import type { JobDetail, JobTransitionAction, JobTransitionRequest } from "@/api/admin/contracts/job-management.schema";
import { AdminAsyncState } from "@/components/admin";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { getJobDetailUseCase, transitionJobUseCase } from "../usecases";
import type { JobMutationIntent } from "../models/job-mutation.model";
import { classifyMutationFailure, createJobMutationIntent, getMutationFailureMessage, isIdempotencyConflict } from "../models/job-mutation.model";
import { commandReasonSchema } from "../schemas/job-management.schema";

const actionLabels: Record<JobTransitionAction, string> = { CANCEL: "Hủy ca", OPEN_DISPUTE: "Mở tranh chấp", CONFIRM_COMPLETION: "Xác nhận hoàn tất" };
type Payload = JobTransitionRequest;
type Intent = JobMutationIntent<JobTransitionAction, Payload>;

export function JobTransitionDialog({ open, onOpenChange, job, action, intent, actorScope, onIntentChange, onBlockingChange, onUpdated, onApplied }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: JobDetail;
  action: JobTransitionAction | null;
  intent: Intent | null;
  actorScope: string;
  onIntentChange: (intent: Intent | null) => void;
  onBlockingChange: (blocked: boolean) => void;
  onUpdated: (detail?: JobDetail) => void;
  onApplied: (message: string) => void;
}) {
  const authStatus = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AdminApiError | null>(null);
  const [blockedByKeyConflict, setBlockedByKeyConflict] = useState(false);
  const uncertain = Boolean(intent && !busy && !blockedByKeyConflict);
  const [reconciledVersion, setReconciledVersion] = useState<number | null>(null);
  const [success, setSuccess] = useState(false);
  const lock = useRef(false);
  const selectedAction = intent?.action ?? action;
  const currentIdentity = isCurrentAuthorization(authStatus, user) && user
    ? `${user.id}:${user.authSubject}:${user.sessionId}`
    : "";
  const capability = selectedAction === "CONFIRM_COMPLETION" ? "completion.confirm_on_behalf" : "support.case.manage";
  const canSend = Boolean(selectedAction && currentIdentity && currentIdentity === actorScope && hasCapability(capability) && job.allowedActions.includes(selectedAction));
  const canRetry = Boolean(intent && uncertain && !blockedByKeyConflict && reconciledVersion === job.version && canSend && intent.actorScope === actorScope && intent.jobId === job.id);

  const submit = async () => {
    if (lock.current || !selectedAction || !canSend) return;
    let payload: Payload;
    let requestIntent: Intent;
    let isReplay = false;
    if (intent) {
      if (!canRetry) return;
      payload = intent.payload;
      requestIntent = intent;
      isReplay = true;
    } else {
      const parsedReason = commandReasonSchema.safeParse(reason);
      if (!parsedReason.success) { setError(new AdminApiError(parsedReason.error.issues[0]?.message ?? "Lý do chưa hợp lệ.", "validation")); return; }
      payload = Object.freeze({ expectedVersion: job.version, reason: parsedReason.data, action: selectedAction, evidenceIds: [] });
      if (!user || !currentIdentity || currentIdentity !== actorScope) return;
      requestIntent = createJobMutationIntent({ actorScope, actorId: user.id, jobId: job.id, action: selectedAction, reason: parsedReason.data, expectedVersion: job.version, key: crypto.randomUUID(), payload });
      onIntentChange(requestIntent);
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    onBlockingChange(true);
    try {
      const receipt = await transitionJobUseCase(job.id, payload, requestIntent.key);
      if (receipt.status !== "APPLIED" || receipt.resourceId !== job.id || receipt.resourceType !== "jobs") {
        throw new AdminApiError("Backend chưa xác nhận trạng thái áp dụng lệnh.", "invalid-response");
      }
      onIntentChange(null);
      setReconciledVersion(null);
      setSuccess(true);
      onApplied("Backend đã xác nhận cập nhật ca.");
      onUpdated();
      onOpenChange(false);
    } catch (caught) {
      const failure = caught instanceof AdminApiError ? caught : new AdminApiError("Không thể xác nhận kết quả thao tác.", "network");
      setError(failure);
      if (isIdempotencyConflict(failure)) {
        setBlockedByKeyConflict(true);
        onIntentChange(requestIntent);
      } else if (classifyMutationFailure(failure, isReplay) === "definitive") {
        onIntentChange(null);
        setReconciledVersion(null);
      } else {
        setReconciledVersion(null);
      }
    } finally {
      lock.current = false;
      setBusy(false);
      onBlockingChange(false);
    }
  };

  const reconcile = async () => {
    if (!intent || !uncertain || busy || actorScope !== intent.actorScope) return;
    setBusy(true);
    setError(null);
    const controller = new AbortController();
    try {
      const latest = await getJobDetailUseCase(intent.jobId, controller.signal);
      if (controller.signal.aborted) return;
      setReconciledVersion(latest.data.version);
      onUpdated(latest.data);
      setError(null);
    } catch (caught) {
      if (controller.signal.aborted) return;
      setError(caught instanceof AdminApiError ? caught : new AdminApiError("Không thể đối chiếu ca làm.", "network"));
    } finally { setBusy(false); }
  };

  const close = (next: boolean) => {
    if (!next && busy) return;
    if (!next) { setError(null); setSuccess(false); onBlockingChange(false); }
    onOpenChange(next);
  };
  const actionStillAllowed = selectedAction ? job.allowedActions.includes(selectedAction) : false;

  return <AdminDialog open={open} onOpenChange={close} dismissible={!busy} title={selectedAction ? actionLabels[selectedAction] : "Cập nhật ca"} description="Lệnh chỉ được xác nhận khi Backend trả kết quả áp dụng hợp lệ.">
    <div className="space-y-4">
      {success && <p role="status" className="rounded border border-[var(--admin-success)] p-3 text-sm">Backend đã xác nhận cập nhật ca thành công.</p>}
      {intent && <div className="space-y-2 rounded border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm"><p>Yêu cầu đang chờ đối soát. Nội dung, phiên bản và mã lệnh được giữ nguyên.</p><Button variant="outline" size="sm" disabled={busy} onClick={() => void reconcile()}>Đối chiếu ca hiện tại</Button>{reconciledVersion !== null && <p role="status">Phiên bản ca hiện tại: {reconciledVersion}. Lần đọc này không xác nhận lệnh trước đã hay chưa được áp dụng.</p>}{reconciledVersion !== null && reconciledVersion !== intent.expectedVersion && <p>Phiên bản đã đổi. Không tạo lệnh mới; chỉ có thể gửi lại đúng yêu cầu cũ nếu thao tác vẫn được cho phép.</p>}</div>}
      {blockedByKeyConflict && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">Backend báo mã lệnh đã gắn với nội dung khác. Không thể gửi lại hoặc tạo mã mới cho thao tác này; cần kiểm tra phía Backend.</p>}
      {error && <AdminAsyncState kind="error" error={error} />}
      {uncertain && error && <p role="alert" className="text-sm text-[var(--admin-warning)]">{getMutationFailureMessage(error)}</p>}
      {!intent && <><label className="grid gap-1.5 text-sm">Lý do<textarea className="min-h-24 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3" minLength={10} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label><p className="rounded border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm">Hãy xác nhận đúng ca và thao tác. Hủy ca, mở tranh chấp hoặc xác nhận hoàn tất không tự thực hiện thanh toán.</p></>}
      {intent && !actionStillAllowed && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">Trạng thái hiện tại không còn cho phép gửi lại lệnh. Không tạo mã mới để vượt qua kết quả chưa xác định.</p>}
      <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => close(false)}>{uncertain || blockedByKeyConflict ? "Đóng cửa sổ này" : "Hủy"}</Button>{!blockedByKeyConflict && <Button variant={selectedAction === "CANCEL" ? "destructive" : "primary"} disabled={busy || !canSend || (intent ? !canRetry : false)} aria-busy={busy} onClick={() => void submit()}>{busy ? "Đang gửi…" : intent ? "Gửi lại đúng yêu cầu này" : "Xác nhận thao tác"}</Button>}</div>
    </div>
  </AdminDialog>;
}
