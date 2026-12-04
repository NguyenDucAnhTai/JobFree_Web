import { useEffect, useRef, useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import type { JobCandidate, JobDetail, JobAssignmentOfferRequest } from "@/api/admin/contracts/job-management.schema";
import { AdminAsyncState } from "@/components/admin";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { getJobAssignmentsUseCase, getJobCandidatesUseCase, getJobDetailUseCase, offerJobAssignmentUseCase } from "../usecases";
import type { JobMutationIntent } from "../models/job-mutation.model";
import { classifyMutationFailure, createJobMutationIntent, getMutationFailureMessage, isIdempotencyConflict } from "../models/job-mutation.model";
import { availabilityLabels } from "../models/job-management.model";
import { commandReasonSchema } from "../schemas/job-management.schema";

type Payload = JobAssignmentOfferRequest;
type Intent = JobMutationIntent<"ASSIGN", Payload>;

const asApiError = (value: unknown) => value instanceof AdminApiError ? value : new AdminApiError("Không thể hoàn tất yêu cầu.", "network");

export function ManualAssignmentDialog({ open, onOpenChange, job, actorScope, intent, onIntentChange, onBlockingChange, onUpdated, onApplied, onOffered }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: JobDetail;
  actorScope: string;
  intent: Intent | null;
  onIntentChange: (intent: Intent | null) => void;
  onBlockingChange: (blocked: boolean) => void;
  onUpdated: (detail?: JobDetail) => void;
  onApplied: (message: string) => void;
  onOffered: (assignmentId: string) => void;
}) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const canAssign = isCurrentAuthorization(status, user) && hasCapability("support.case.manage");
  const [candidates, setCandidates] = useState<readonly JobCandidate[]>([]);
  const [candidatesError, setCandidatesError] = useState<AdminApiError | null>(null);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [candidateId, setCandidateId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AdminApiError | null>(null);
  const [blockedByKeyConflict, setBlockedByKeyConflict] = useState(false);
  const uncertain = Boolean(intent && !busy && !blockedByKeyConflict);
  const [reconciledVersion, setReconciledVersion] = useState<number | null>(null);
  const [reconciledAssignments, setReconciledAssignments] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const lock = useRef(false);
  const identity = isCurrentAuthorization(status, user) && user ? `${user.id}:${user.authSubject}:${user.sessionId}` : "";
  const canSend = Boolean(identity && identity === actorScope && useAuthStore.getState().hasCapability("support.case.manage") && job.allowedActions.includes("ASSIGN"));
  const canRetry = Boolean(intent && uncertain && !blockedByKeyConflict && reconciledVersion !== null && reconciledAssignments && canSend && intent.actorScope === actorScope && intent.jobId === job.id);

  useEffect(() => {
    if (!open || !canAssign || !identity || identity !== actorScope) return;
    const controller = new AbortController();
    const requestedJobId = job.id;
    const requestedScope = identity;
    void Promise.resolve().then(() => {
      if (controller.signal.aborted) return null;
      setCandidateLoading(true);
      return getJobCandidatesUseCase(requestedJobId, { sort: "-score,id", limit: 50 }, controller.signal);
    }).then((response) => {
      if (!response || controller.signal.aborted) return;
        const latest = useAuthStore.getState();
        const latestIdentity = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
        if (controller.signal.aborted || latestIdentity !== requestedScope || !latest.hasCapability("support.case.manage")) return;
        setCandidates(response.data);
        setCandidatesError(null);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setCandidatesError(asApiError(cause));
      })
      .finally(() => { if (!controller.signal.aborted) setCandidateLoading(false); });
    return () => controller.abort();
  }, [open, canAssign, job.id, identity, actorScope, refresh]);

  const submit = async () => {
    if (lock.current || !canSend) return;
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
      const candidate = candidates.find((item) => item.worker.id === candidateId);
      if (!candidate?.eligible) { setError(new AdminApiError("Chọn người lao động đang đủ điều kiện theo dữ liệu Backend.", "validation")); return; }
      const latest = useAuthStore.getState();
      const latestIdentity = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (latestIdentity !== actorScope || !latest.hasCapability("support.case.manage") || !job.allowedActions.includes("ASSIGN")) return;
      if (!latest.user) return;
      payload = Object.freeze({ expectedVersion: job.version, reason: parsedReason.data, workerId: candidate.worker.id, availabilityVersion: candidate.availabilityVersion, matchingRuleVersion: candidate.ruleVersion });
      requestIntent = createJobMutationIntent({ actorScope, actorId: latest.user.id, jobId: job.id, action: "ASSIGN", reason: parsedReason.data, expectedVersion: job.version, workerId: candidate.worker.id, availabilityVersion: candidate.availabilityVersion, matchingRuleVersion: candidate.ruleVersion, key: crypto.randomUUID(), payload });
      onIntentChange(requestIntent);
    }
    lock.current = true;
    setBusy(true);
    setError(null);
    onBlockingChange(true);
    try {
      const assignment = await offerJobAssignmentUseCase(job.id, payload, requestIntent.key);
      if (assignment.jobId !== requestIntent.jobId || assignment.workerId !== payload.workerId || assignment.source !== "ADMIN" || assignment.state !== "OFFERED") {
        throw new AdminApiError("Backend chưa xác nhận đúng đề nghị đang chờ phản hồi.", "invalid-response");
      }
      onIntentChange(null);
      onApplied("Backend đã xác nhận gửi đề nghị cho người lao động.");
      setReconciledVersion(null);
      setReconciledAssignments(false);
      onOffered(assignment.id);
      onUpdated();
      onOpenChange(false);
    } catch (cause) {
      const failure = asApiError(cause);
      setError(failure);
      if (isIdempotencyConflict(failure)) {
        setBlockedByKeyConflict(true);
        onIntentChange(requestIntent);
      } else if (classifyMutationFailure(failure, isReplay) === "definitive") {
        onIntentChange(null);
        setReconciledVersion(null);
        setReconciledAssignments(false);
      } else {
        setReconciledVersion(null);
        setReconciledAssignments(false);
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
      const [detailResult, assignmentsResult] = await Promise.all([
        getJobDetailUseCase(intent.jobId, controller.signal),
        getJobAssignmentsUseCase(intent.jobId, { sort: "-createdAt,id" }, controller.signal),
      ]);
      const latest = useAuthStore.getState();
      const latestIdentity = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (controller.signal.aborted || latestIdentity !== actorScope || !latest.hasCapability("support.case.manage")) return;
      setReconciledVersion(detailResult.data.version);
      setReconciledAssignments(true);
      onUpdated(detailResult.data);
      void assignmentsResult;
    } catch (cause) {
      if (!controller.signal.aborted) setError(asApiError(cause));
    } finally { setBusy(false); }
  };

  const close = (next: boolean) => { if (!next && busy) return; onOpenChange(next); };
  const selectedWorker = intent ? candidates.find((candidate) => candidate.worker.id === intent.workerId)?.worker.displayName : candidates.find((candidate) => candidate.worker.id === candidateId)?.worker.displayName;

  return <AdminDialog open={open} onOpenChange={close} dismissible={!busy} title="Gửi đề nghị nhận ca" description="Đề nghị được gửi tới người lao động; đây chưa phải xác nhận nhận ca.">
    <div className="space-y-4">
      {candidateLoading && <AdminAsyncState kind="loading" />}
      {candidatesError && <AdminAsyncState kind="error" error={candidatesError} onRetry={() => setRefresh((value) => value + 1)} />}
      {!intent && <>
        <label className="grid gap-1.5 text-sm">Người lao động đủ điều kiện<select className="h-10 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3" value={candidateId} onChange={(event) => setCandidateId(event.target.value)} disabled={candidateLoading || !canAssign}>
          <option value="">Chọn người lao động</option>{candidates.map((candidate) => <option key={candidate.worker.id} value={candidate.worker.id} disabled={!candidate.eligible}>{candidate.worker.displayName} · {availabilityLabels[candidate.availabilityState]}{candidate.eligible ? "" : " · chưa đủ điều kiện"}</option>)}
        </select></label>
        {candidateId && candidates.find((candidate) => candidate.worker.id === candidateId)?.ineligibilityReasons.length ? <p className="text-sm text-[var(--admin-muted)]">Người lao động chưa đáp ứng điều kiện theo quy tắc Backend hiện tại.</p> : null}
        <label className="grid gap-1.5 text-sm">Lý do đề nghị<textarea className="min-h-24 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3" minLength={10} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      </>}
      {intent && <div className="space-y-2 rounded border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm"><p>Yêu cầu đang chờ đối soát cho {selectedWorker ?? "người lao động đã chọn"}. Lý do, phiên bản sẵn sàng, quy tắc ghép và mã lệnh đã được khóa.</p><Button variant="outline" size="sm" disabled={busy} onClick={() => void reconcile()}>Đối chiếu ca và đề nghị hiện tại</Button>{reconciledVersion !== null && <p role="status">Đã đọc phiên bản ca {reconciledVersion} và danh sách đề nghị. Dữ liệu đọc không chứng minh lệnh trước chưa chạy.</p>}</div>}
      {error && <><AdminAsyncState kind="error" error={error} /><p role="alert" className="text-sm text-[var(--admin-warning)]">{uncertain ? getMutationFailureMessage(error) : "Lệnh chưa được xác nhận thành công."}</p></>}
      {blockedByKeyConflict && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">Backend báo mã lệnh đã gắn với nội dung khác. Không thể gửi lại hoặc tạo mã mới cho thao tác này; cần kiểm tra phía Backend.</p>}
      <p className="rounded border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm">Khi gửi, hệ thống có thể thông báo cho người lao động. Trạng thái chỉ là “đã gửi đề nghị” cho tới khi họ phản hồi.</p>
      <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => close(false)}>{uncertain || blockedByKeyConflict ? "Đóng cửa sổ này" : "Hủy"}</Button>{!blockedByKeyConflict && <Button disabled={busy || !canSend || (intent ? !canRetry : !candidateId)} aria-busy={busy} onClick={() => void submit()}>{busy ? "Đang gửi…" : intent ? "Gửi lại đúng đề nghị này" : "Xác nhận gửi đề nghị"}</Button>}</div>
    </div>
  </AdminDialog>;
}
