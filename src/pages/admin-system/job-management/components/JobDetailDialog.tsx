import { useEffect, useRef, useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import type { JobAssignment, JobDetail, JobEvent, JobTransitionAction } from "@/api/admin/contracts/job-management.schema";
import { AdminAsyncState } from "@/components/admin";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { getJobAssignmentsUseCase, getJobDetailUseCase, getJobEventsUseCase } from "../usecases";
import type { JobMutationIntent } from "../models/job-mutation.model";
import type { JobAssignmentOfferRequest, JobAssignmentWithdrawRequest, JobTransitionRequest } from "@/api/admin/contracts/job-management.schema";
import { JobTimeline } from "./JobTimeline";
import { JobAssignmentList } from "./JobAssignmentList";
import { JobTransitionDialog } from "./JobTransitionDialog";
import { ManualAssignmentDialog } from "./ManualAssignmentDialog";
import { JobAssignmentDetailDialog } from "./JobAssignmentDetailDialog";
import { fundsLabels, jobStateLabels, paymentLabels } from "../models/job-management.model";
import { formatAdminDateTime } from "@/components/admin";

const apiError = (error: unknown) => error instanceof AdminApiError ? error : new AdminApiError("Không thể tải chi tiết ca.", "network");
type TransitionIntent = JobMutationIntent<JobTransitionAction, JobTransitionRequest>;
type OfferIntent = JobMutationIntent<"ASSIGN", JobAssignmentOfferRequest>;
type WithdrawIntent = JobMutationIntent<"WITHDRAW", JobAssignmentWithdrawRequest>;

export function JobDetailDialog({ jobId, jobCode, actorScope, open, onClose, onUpdated, onApplied, onPendingChange, refreshKey }: {
  jobId: string;
  jobCode: string;
  actorScope: string;
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
  onApplied: (message: string) => void;
  onPendingChange: (pending: boolean) => void;
  refreshKey: number;
}) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const identity = isCurrentAuthorization(status, user) && user ? `${user.id}:${user.authSubject}:${user.sessionId}` : "";
  const authorized = identity === actorScope && hasCapability("operations.dashboard.read");
  const [detail, setDetail] = useState<JobDetail | null>(null);
  const [events, setEvents] = useState<readonly JobEvent[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<readonly JobAssignment[]>([]);
  const [error, setError] = useState<AdminApiError | null>(null);
  const [eventsError, setEventsError] = useState<AdminApiError | null>(null);
  const [assignmentsError, setAssignmentsError] = useState<AdminApiError | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [retry, setRetry] = useState(0);
  const [transitionAction, setTransitionAction] = useState<JobTransitionAction | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [assignmentId, setAssignmentId] = useState<string | null>(null);
  const [transitionIntent, setTransitionIntent] = useState<TransitionIntent | null>(null);
  const [offerIntent, setOfferIntent] = useState<OfferIntent | null>(null);
  const [withdrawIntent, setWithdrawIntent] = useState<WithdrawIntent | null>(null);
  const [operationBusy, setOperationBusy] = useState(false);
  const eventMoreController = useRef<AbortController | null>(null);
  const canSupport = identity === actorScope && hasCapability("support.case.manage");
  const canConfirm = identity === actorScope && hasCapability("completion.confirm_on_behalf");

  useEffect(() => { onPendingChange(Boolean(transitionIntent || offerIntent || withdrawIntent)); }, [transitionIntent, offerIntent, withdrawIntent, onPendingChange]);
  useEffect(() => () => eventMoreController.current?.abort(), [open, jobId]);

  useEffect(() => {
    if (!open || !authorized) return;
    const controller = new AbortController();
    const scope = actorScope;
    void Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setLoading(true); setError(null); setEventsError(null); setAssignmentsError(null);
      return Promise.allSettled([
        getJobDetailUseCase(jobId, controller.signal),
        getJobEventsUseCase(jobId, { pageSize: 20, sort: "-occurredAt,id" }, controller.signal),
        getJobAssignmentsUseCase(jobId, { sort: "-createdAt,id" }, controller.signal),
      ]);
    }).then((results) => {
      if (!results || controller.signal.aborted) return;
      const latest = useAuthStore.getState();
      const latestScope = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (latestScope !== scope || !latest.hasCapability("operations.dashboard.read")) return;
      const [jobResult, eventResult, assignmentResult] = results;
      if (jobResult.status === "fulfilled") setDetail(jobResult.value.data); else setError(apiError(jobResult.reason));
      if (eventResult.status === "fulfilled") { setEvents(eventResult.value.data); setCursor(eventResult.value.page.hasMore ? eventResult.value.page.nextCursor : null); } else setEventsError(apiError(eventResult.reason));
      if (assignmentResult.status === "fulfilled") setAssignments(assignmentResult.value.data); else setAssignmentsError(apiError(assignmentResult.reason));
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError(apiError(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open, authorized, actorScope, jobId, retry, refreshKey]);

  const loadMore = async () => {
    if (!cursor || loadingMore || !authorized) return;
    const controller = new AbortController();
    eventMoreController.current = controller;
    setLoadingMore(true); setEventsError(null);
    try {
      const result = await getJobEventsUseCase(jobId, { cursor, pageSize: 20, sort: "-occurredAt,id" }, controller.signal);
      const latest = useAuthStore.getState();
      const latestScope = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (!controller.signal.aborted && latestScope === actorScope && latest.hasCapability("operations.dashboard.read")) {
        setEvents((current) => [...current, ...result.data]); setCursor(result.page.hasMore ? result.page.nextCursor : null);
      }
    } catch (cause) { setEventsError(apiError(cause)); }
    finally { if (eventMoreController.current === controller) eventMoreController.current = null; setLoadingMore(false); }
  };

  const allowedActions = detail?.allowedActions ?? [];
  const actions: { key: JobTransitionAction; label: string }[] = [
    ...(canSupport && allowedActions.includes("CANCEL") ? [{ key: "CANCEL" as const, label: "Hủy ca" }] : []),
    ...(canSupport && allowedActions.includes("OPEN_DISPUTE") ? [{ key: "OPEN_DISPUTE" as const, label: "Mở tranh chấp" }] : []),
    ...(canConfirm && allowedActions.includes("CONFIRM_COMPLETION") ? [{ key: "CONFIRM_COMPLETION" as const, label: "Xác nhận hoàn tất" }] : []),
  ];
  const refreshDetail = () => onUpdated();
  const safeClose = () => { if (!operationBusy) onClose(); };

  return <>
    <AdminDialog open={open} onOpenChange={(next) => { if (!next) safeClose(); }} title={`Chi tiết ca ${jobCode}`} description="Thông tin trạng thái và hoạt động được tải trực tiếp từ hệ thống.">
      {!authorized ? <p role="alert" className="text-sm">Phiên hiện tại không có quyền xem chi tiết ca.</p> : loading && !detail ? <AdminAsyncState kind="loading" /> : error && !detail ? <AdminAsyncState kind="error" error={error} onRetry={() => setRetry((value) => value + 1)} /> : detail ? <div className="max-h-[75vh] space-y-6 overflow-y-auto pr-1">
        {error && <AdminAsyncState kind="error" error={error} onRetry={() => setRetry((value) => value + 1)} />}
        <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-semibold">Thông tin ca</h2><div className="flex flex-wrap gap-2">{allowedActions.includes("ASSIGN") && canSupport && <Button size="sm" onClick={() => setOfferOpen(true)}>Gửi đề nghị</Button>}{actions.map((action) => <Button size="sm" variant={action.key === "CANCEL" ? "destructive" : "outline"} key={action.key} onClick={() => setTransitionAction(action.key)}>{action.label}</Button>)}</div></div>
          <dl className="grid gap-3 sm:grid-cols-2">{[["Tên ca", detail.title], ["Nhà tuyển dụng", detail.employer.displayName], ["Dịch vụ", detail.service.label], ["Khu vực", detail.region.label], ["Địa chỉ", detail.location.address || detail.addressSummary], ["Thời gian", `${formatAdminDateTime(detail.startsAt)} – ${formatAdminDateTime(detail.endsAt)}`], ["Người lao động", `${detail.assignedWorkers}/${detail.requiredWorkers}`]].map(([label, value]) => <div key={label} className="rounded border border-[var(--admin-border)] p-3"><dt className="text-xs text-[var(--admin-muted)]">{label}</dt><dd className="mt-1 text-sm font-medium">{value}</dd></div>)}</dl>
        </section>
        <section className="space-y-2"><h2 className="text-base font-semibold">Trạng thái vận hành</h2><p className="text-sm">{jobStateLabels[detail.jobState]} · Thanh toán: {paymentLabels[detail.paymentState]} · Quỹ: {fundsLabels[detail.fundsState]}</p></section>
        {(transitionIntent || offerIntent || withdrawIntent) && <p role="status" className="rounded border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm">Có thao tác chưa xác định kết quả. Hãy tiếp tục đối soát trước khi đổi ca hoặc tạo thao tác khác.</p>}
        <JobAssignmentList assignments={assignments} error={assignmentsError} onOpen={(assignment) => { if (!withdrawIntent || withdrawIntent.assignmentId === assignment.id) setAssignmentId(assignment.id); }} onRetry={() => setRetry((value) => value + 1)} />
        <JobTimeline events={events} hasMore={Boolean(cursor)} loadingMore={loadingMore} error={eventsError} onLoadMore={() => void loadMore()} onRetry={() => setRetry((value) => value + 1)} />
        {loading && <p role="status" className="text-xs text-[var(--admin-muted)]">Đang cập nhật thông tin…</p>}
      </div> : <AdminAsyncState kind="empty" />}
    </AdminDialog>
    {detail && <JobTransitionDialog open={Boolean(transitionAction)} onOpenChange={(value) => { if (!value) setTransitionAction(null); }} job={detail} action={transitionAction} intent={transitionIntent} actorScope={actorScope} onIntentChange={(intent) => { setTransitionIntent(intent); if (intent) onPendingChange(true); }} onBlockingChange={setOperationBusy} onUpdated={refreshDetail} onApplied={onApplied} />}
    {detail && <ManualAssignmentDialog open={offerOpen} onOpenChange={setOfferOpen} job={detail} actorScope={actorScope} intent={offerIntent} onIntentChange={(intent) => { setOfferIntent(intent); if (intent) onPendingChange(true); }} onBlockingChange={setOperationBusy} onUpdated={refreshDetail} onApplied={onApplied} onOffered={setAssignmentId} />}
    <JobAssignmentDetailDialog assignmentId={assignmentId} jobId={jobId} open={Boolean(assignmentId)} actorScope={actorScope} intent={withdrawIntent} onIntentChange={(intent) => { setWithdrawIntent(intent); if (intent) onPendingChange(true); }} onUpdated={refreshDetail} onApplied={onApplied} onBlockingChange={setOperationBusy} onOpenChange={(next) => { if (!next) setAssignmentId(null); }} />
  </>;
}
