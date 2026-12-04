import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import type { CaseDetail, CaseEvent, CaseItem, CaseTransitionRequest } from "@/api/admin/contracts/case-management.schema";
import { AdminAsyncState, AdminDialog, AdminTableSkeleton } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { acquireCaseMutationLock, actorScope, caseSeverityLabels, caseStateLabels, caseTypeLabels, clearCaseIntent, getCaseIntent, getOrCreateCaseIntent, markCaseIntentDispatched, subscribeCaseIntents, updateCaseIntent, isCaseTransitionAllowed } from "../models/case-management.model";
import type { AnyCaseIntent, CaseIntent } from "../models/case-management.model";
import { currentCaseActor, getCaseDetailUseCase, getCaseEventsUseCase, transitionCaseUseCase } from "../usecases/caseManagement.usecase";
import { CaseFindings } from "./CaseFindings";
import { CaseTimeline } from "./CaseTimeline";
import { CaseTransitionForm } from "./CaseTransitionForm";

function errorFor(error: unknown) { return error instanceof AdminApiError ? error : new AdminApiError("Không thể hoàn tất yêu cầu.", "network"); }
function mutationFailure(error: unknown, intent: AnyCaseIntent, replay: boolean) {
  const apiError = errorFor(error);
  const conflict = ["IDEMPOTENCY_CONFLICT", "IDEMPOTENCY_KEY_REUSED"].includes(apiError.backendCode ?? "");
  if (conflict) { updateCaseIntent(intent, "conflict"); return "Mã yêu cầu bị xung đột. Không gửi lại hoặc tạo mã mới; hãy nhờ quản trị viên đối soát."; }
  if (replay) { updateCaseIntent(intent, "uncertain"); return "Chưa xác định được kết quả trước đó. Giữ nguyên yêu cầu và mã gửi để đối chiếu; không tạo yêu cầu mới."; }
  const definitelyRejected = [400, 401, 403, 404, 422].includes(apiError.status ?? -1) || (apiError.status === 412 && apiError.backendCode === "ETAG_MISMATCH") || (apiError.status === 409 && ["VERSION_CONFLICT", "INVALID_STATE"].includes(apiError.backendCode ?? ""));
  if (definitelyRejected) { clearCaseIntent(intent); return apiError.status === 401 ? "Phiên quản trị đã hết hạn." : apiError.status === 403 ? "Bạn không có quyền thực hiện thao tác này." : "Thao tác không còn phù hợp với trạng thái hiện tại. Hãy tải lại thông tin hồ sơ."; }
  updateCaseIntent(intent, "uncertain");
  return "Chưa xác định được kết quả. Chỉ gửi lại cùng thao tác với cùng mã gửi. Nếu vẫn không xác định, hãy dừng lại và nhờ quản trị viên kiểm tra.";
}
function Detail({ label, value }: { label: string; value: string }) { return <div className="min-w-0 rounded-md border border-[var(--admin-border)] p-3"><p className="text-xs font-medium text-[var(--admin-muted)]">{label}</p><p className="mt-1 break-words text-sm">{value}</p></div>; }

export function CaseDetailDialog({ item, scope, onClose, onChanged }: { item: CaseItem; scope: string; onClose: () => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<CaseDetail | null>(null); const [detailError, setDetailError] = useState<AdminApiError | null>(null); const [detailLoading, setDetailLoading] = useState(true); const [detailRevision, setDetailRevision] = useState(0);
  const [events, setEvents] = useState<CaseEvent[]>([]); const [eventsError, setEventsError] = useState<AdminApiError | null>(null); const [eventsLoading, setEventsLoading] = useState(true); const [eventsRevision, setEventsRevision] = useState(0); const [nextCursor, setNextCursor] = useState<string | null>(null); const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState(false); const busyRef = useRef(false); const [commandError, setCommandError] = useState(""); const [commandNotice, setCommandNotice] = useState(""); const cursorRequest = useRef<AbortController | null>(null); const mounted = useRef(true);
  const existingIntent = getCaseIntent(scope, item.id, "transition") as CaseIntent<CaseTransitionRequest> | undefined;
  const [action, setAction] = useState(existingIntent?.action ?? ""); const [reason, setReason] = useState(existingIntent?.payload.reason ?? "");
  const transitionIntent = useSyncExternalStore(subscribeCaseIntents, () => getCaseIntent(scope, item.id, "transition") as CaseIntent<CaseTransitionRequest> | undefined, () => undefined);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; cursorRequest.current?.abort(); }; }, []);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => getCaseDetailUseCase(scope, item.id, controller.signal)).then((value) => {
      const actor = currentCaseActor(); if (!controller.signal.aborted && actor && actorScope(actor) === scope) setDetail(value);
    }).catch((failure: unknown) => { const actor = currentCaseActor(); if (!controller.signal.aborted && actor && actorScope(actor) === scope) setDetailError(errorFor(failure)); }).finally(() => { if (!controller.signal.aborted && actorScope(currentCaseActor() ?? { actorId: "", authSubject: "", sessionId: "" }) === scope) setDetailLoading(false); });
    return () => controller.abort();
  }, [item.id, detailRevision, scope]);
  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => getCaseEventsUseCase(scope, item.id, undefined, controller.signal)).then((result) => {
      const actor = currentCaseActor(); if (!controller.signal.aborted && actor && actorScope(actor) === scope) { setEvents(result.rows); setNextCursor(result.page.nextCursor); }
    }).catch((failure: unknown) => { const actor = currentCaseActor(); if (!controller.signal.aborted && actor && actorScope(actor) === scope) setEventsError(errorFor(failure)); }).finally(() => { if (!controller.signal.aborted && actorScope(currentCaseActor() ?? { actorId: "", authSubject: "", sessionId: "" }) === scope) setEventsLoading(false); });
    return () => { controller.abort(); cursorRequest.current?.abort(); };
  }, [item.id, eventsRevision, scope]);

  async function submitTransition(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const actor = currentCaseActor();
    if (busyRef.current || !actor || actorScope(actor) !== scope || !detail || detailLoading || detailError || detail.id !== item.id || !action || reason.trim().length < 10) return;
    const existing = getCaseIntent(scope, item.id, "transition") as CaseIntent<CaseTransitionRequest> | undefined;
    if (!existing && !isCaseTransitionAllowed(detail, action)) return;
    if (existing && (existing.action !== action || existing.payload.reason !== reason.trim())) { setCommandError("Không thể thay đổi yêu cầu đang chờ. Hãy tiếp tục bằng nội dung ban đầu."); return; }
    if (existing?.status === "pending" && !busyRef.current) { setCommandNotice("Thao tác trước đó vẫn đang được gửi. Hãy đợi kết quả trước khi tiếp tục."); return; }
    const request: CaseTransitionRequest = existing ? existing.payload : { expectedVersion: detail.version, reason: reason.trim(), action: action as CaseTransitionRequest["action"] };
    let intent: CaseIntent<CaseTransitionRequest>;
    try { intent = existing ?? getOrCreateCaseIntent(actor, item.id, action, request, detail.version, "transition"); }
    catch { setCommandError("Hồ sơ đang có một yêu cầu khác chưa được giải quyết. Hãy đối soát yêu cầu trước đó."); return; }
    if (intent.status === "conflict") return;
    const release = acquireCaseMutationLock(intent); if (!release || busyRef.current) { if (!existing) clearCaseIntent(intent); return; }
    const replay = intent.attempts > 0;
    busyRef.current = true; setBusy(true); setCommandError(""); setCommandNotice("");
    try {
      const current = currentCaseActor();
      if (!current || actorScope(current) !== scope || detailLoading || detailError || !detail || detail.id !== item.id || action !== intent.action || reason.trim() !== request.reason || request.expectedVersion !== intent.expectedVersion || (!existing && (!isCaseTransitionAllowed(detail, action) || detail.version !== request.expectedVersion))) throw new AdminApiError("Quyền hoặc trạng thái hồ sơ đã thay đổi nên thao tác bị tạm dừng.", "forbidden");
      const dispatched = markCaseIntentDispatched(intent); if (!dispatched) return;
      const receipt = await transitionCaseUseCase(scope, item.id, request, dispatched.key);
      if (receipt.status === "ACCEPTED") { updateCaseIntent(intent, "uncertain"); const after = currentCaseActor(); if (mounted.current && after && actorScope(after) === scope) setCommandNotice("Hệ thống đã nhận yêu cầu nhưng chưa xác nhận kết quả cuối cùng. Mã gửi được giữ nguyên để đối chiếu."); return; }
      clearCaseIntent(intent);
      const after = currentCaseActor(); if (mounted.current && after && actorScope(after) === scope) onChanged();
    } catch (failure) {
      const message = mutationFailure(failure, intent, replay); const after = currentCaseActor(); if (mounted.current && after && actorScope(after) === scope) {
        setCommandError(message);
        if (failure instanceof AdminApiError && [409, 412].includes(failure.status ?? -1) && failure.backendCode !== "IDEMPOTENCY_CONFLICT" && failure.backendCode !== "REQUEST_IN_PROGRESS") { setDetail(null); setDetailError(null); setDetailLoading(true); setDetailRevision((value) => value + 1); }
      }
    } finally { release(); busyRef.current = false; const after = currentCaseActor(); if (mounted.current && after && actorScope(after) === scope) setBusy(false); }
  }

  async function loadMoreEvents() {
    if (!nextCursor || eventsLoading || loadingMore || eventsError || !currentCaseActor()) return;
    cursorRequest.current?.abort(); const controller = new AbortController(); cursorRequest.current = controller; setLoadingMore(true);
    try { const next = await getCaseEventsUseCase(scope, item.id, nextCursor, controller.signal); const actor = currentCaseActor(); if (!controller.signal.aborted && actor && actorScope(actor) === scope) { setEvents((previous) => [...previous, ...next.rows]); setNextCursor(next.page.nextCursor); } }
    catch (failure) { const actor = currentCaseActor(); if (!controller.signal.aborted && actor && actorScope(actor) === scope) setEventsError(errorFor(failure)); }
    finally { if (cursorRequest.current === controller) cursorRequest.current = null; if (!controller.signal.aborted) setLoadingMore(false); }
  }

  const intentStatus = transitionIntent?.status;
  return <AdminDialog open onOpenChange={(open) => { if (!open && !busyRef.current) onClose(); }} dismissible={!busy} title={`Hồ sơ ${item.code}`} description="Chi tiết, lịch sử và thao tác được hệ thống cho phép.">
    {detailLoading ? <AdminTableSkeleton columns={2} /> : detailError ? <AdminAsyncState kind="error" error={detailError} onRetry={() => { setDetail(null); setDetailError(null); setDetailLoading(true); setDetailRevision((value) => value + 1); }} /> : detail ? <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2" aria-label="Thông tin vụ việc"><Detail label="Tiêu đề" value={detail.subject} /><Detail label="Loại" value={caseTypeLabels[detail.type] ?? "Khác"} /><Detail label="Trạng thái" value={caseStateLabels[detail.state]} /><Detail label="Mức độ" value={caseSeverityLabels[detail.severity]} /><Detail label="Người phụ trách" value={detail.assignee?.displayName ?? "Chưa phân công"} /><Detail label="Ca làm liên kết" value={detail.jobId ? "Đã liên kết ca làm" : "Không liên kết"} /><Detail label="Mô tả" value={detail.description} /><Detail label="Bằng chứng liên kết" value={detail.evidenceIds.length ? String(detail.evidenceIds.length) : "Chưa có"} /></section>
      <CaseFindings detail={detail} />
      <CaseTimeline events={events} loading={eventsLoading} error={eventsError} nextCursor={nextCursor} loadingMore={loadingMore} onRetry={() => { cursorRequest.current?.abort(); cursorRequest.current = null; setLoadingMore(false); setEvents([]); setNextCursor(null); setEventsError(null); setEventsLoading(true); setEventsRevision((value) => value + 1); }} onLoadMore={() => void loadMoreEvents()} />
      <CaseTransitionForm item={detail} action={action} reason={reason} onAction={setAction} onReason={setReason} busy={busy} error={commandError} notice={commandNotice} intentStatus={intentStatus} onSubmit={(submitEvent) => void submitTransition(submitEvent)} />
      <details className="rounded-md border border-[var(--admin-border)] p-3"><summary className="cursor-pointer text-sm font-medium">Phân công và kết quả giải quyết</summary><p className="mt-2 text-sm text-[var(--admin-muted)]">Chưa thể phân công khi chưa có danh sách nhân sự được xác thực. Thêm kết quả cần bằng chứng đã gửi; thao tác giải quyết cần mã phù hợp do hệ thống cung cấp.</p></details>
    </div> : null}
    <div className="mt-4 flex justify-end"><Button type="button" variant="outline" onClick={onClose} disabled={busy}>Đóng</Button></div>
  </AdminDialog>;
}
