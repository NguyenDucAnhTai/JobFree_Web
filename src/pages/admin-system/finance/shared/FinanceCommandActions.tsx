import { useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { AdminConfirmDialog } from "@/components/admin/AdminDialog";
import { Button } from "@/components/ui/button";
import { currentFinanceActor, FINANCE_CAPABILITY } from "./finance-access";
import { acquireFinanceLock, canSubmitFinanceExecution, clearFinanceIntent, financeAuthorizationGeneration, getFinanceIntent, getOrCreateFinanceIntent, getUnresolvedFinanceIntent, hasBlockingFinanceIntent, isFinanceAuthorizationGenerationCurrent, markFinanceExecutionCreated, markFinanceIntentDispatched, setFinanceIntentStatus } from "./finance-intent.model";
import { useAuthStore, isCurrentAuthorization } from "@/stores";
import { financeCommandUseCase } from "./finance.usecase";
import { executionActionSchema, executionCreateSchema, proposalActionSchema, proposalApprovalSchema, proposalSubmitSchema, proposalUpdateSchema } from "@/api/admin/contracts/finance.schema";

type RecordValue = Record<string, unknown>;
type Action = "update-proposal" | "submit-proposal" | "cancel-proposal" | "approve" | "reject" | "request-evidence" | "create-execution" | "submit-execution" | "inquire-execution";
type Confirmation = Readonly<{ action: Action; payload: Readonly<Record<string, unknown>>; id: string; version: number; state: string; kind: string; generation: number; description: string }>;
const str = (value: unknown) => typeof value === "string" ? value : "";
const num = (value: unknown) => typeof value === "number" ? value : 0;
const kinds = new Set(["REFUND", "ADJUSTMENT", "PAYOUT_EXCEPTION", "PAYOUT_BATCH"]);
const actionLabels: Record<Action, string> = { "update-proposal": "Cập nhật đề nghị", "submit-proposal": "Gửi đề nghị duyệt", "cancel-proposal": "Hủy đề nghị", approve: "Phê duyệt đề nghị", reject: "Từ chối đề nghị", "request-evidence": "Yêu cầu bổ sung bằng chứng", "create-execution": "Tạo lệnh chuyển tiền", "submit-execution": "Gửi lệnh chuyển tiền", "inquire-execution": "Tra soát lệnh chuyển tiền" };

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
function draftFor(action: Action, record: RecordValue, reason: string, amount: string) {
  const version = num(record.version); const evidenceIds = Array.isArray(record.evidenceIds) ? record.evidenceIds as string[] : [];
  const parsed = action === "update-proposal" ? proposalUpdateSchema.safeParse({ expectedVersion: version, amount: { amount: amount.trim(), currency: "VND" }, reason: reason.trim(), evidenceIds })
    : action === "submit-proposal" ? proposalSubmitSchema.safeParse({ expectedVersion: version, reason: reason.trim(), evidenceIds })
    : action === "cancel-proposal" ? proposalActionSchema.safeParse({ expectedVersion: version, reason: reason.trim() })
    : action === "approve" || action === "reject" || action === "request-evidence" ? proposalApprovalSchema.safeParse({ expectedVersion: version, reason: reason.trim(), decision: action === "approve" ? "APPROVE" : action === "reject" ? "REJECT" : "REQUEST_EVIDENCE", evidenceIds: [] })
    : action === "create-execution" ? executionCreateSchema.safeParse({ proposalId: str(record.id), approvalId: str(record.approvalId), expectedProposalVersion: version, reason: reason.trim() })
    : executionActionSchema.safeParse({ expectedVersion: version, reason: reason.trim() });
  return parsed.success ? freeze(structuredClone(parsed.data) as Record<string, unknown>) : null;
}
function actionAllowed(action: Action, record: RecordValue, actorId: string, kind: string) {
  const state = str(record.state); const proposal = typeof record.sourceId === "string";
  if (!kinds.has(kind)) return false;
  if (["update-proposal", "submit-proposal", "cancel-proposal"].includes(action)) return proposal && str((record.maker as RecordValue | undefined)?.id) === actorId && (action === "update-proposal" ? state === "DRAFT" : action === "submit-proposal" ? ["DRAFT", "NEEDS_EVIDENCE"].includes(state) && Array.isArray(record.evidenceIds) && record.evidenceIds.length > 0 : ["DRAFT", "PROPOSED", "PENDING_REVIEW", "NEEDS_EVIDENCE"].includes(state));
  if (["approve", "reject", "request-evidence"].includes(action)) return proposal && state === "PENDING_REVIEW" && str((record.maker as RecordValue | undefined)?.id) !== actorId;
  if (action === "create-execution") return proposal && state === "APPROVED" && typeof record.approvalId === "string" && record.executionId == null;
  if (action === "submit-execution") return typeof record.proposalId === "string" && typeof record.approvalId === "string" && state === "READY";
  return typeof record.proposalId === "string" && typeof record.approvalId === "string" && ["UNKNOWN", "PROCESSING"].includes(state);
}
function confirmationDescription(action: Action, record: RecordValue, payload: RecordValue, kind: string) {
  const value = payload.amount && typeof payload.amount === "object" ? payload.amount as RecordValue : record.amount as RecordValue | undefined;
  const amount = value && typeof value.amount === "string" && typeof value.currency === "string" ? `${value.amount} ${value.currency}` : "Không có số tiền trong dữ liệu trả về";
  const party = [record.subject, record.worker, record.employer].find((item) => item && typeof item === "object") as RecordValue | undefined;
  const lines = [
    `Thao tác: ${actionLabels[action]}`,
    `Hồ sơ: ${str(record.orderCode ?? record.reference ?? record.merchantRequestRef ?? record.id)}`,
    `Loại nghiệp vụ: ${kind}`,
    `Số tiền: ${amount}`,
    ...(party?.displayName ? [`Đối tượng: ${str(party.displayName)}`] : []),
    ...([record.sourceId, record.proposalId, record.merchantRequestRef].filter((item): item is string => typeof item === "string").map((item) => `Tham chiếu liên quan: ${item}`)),
    ...(record.bankAccountMasked ? [`Tài khoản: ${str(record.bankAccountMasked)}`] : []),
    `Trạng thái hiện tại: ${str(record.state)}`,
    `Lý do: ${str(payload.reason)}`,
    action === "approve" ? "Phê duyệt không đồng nghĩa với việc lệnh chuyển tiền đã được gửi." :
      action === "submit-execution" ? "Lệnh có thể được tiếp nhận để xử lý; điều này chưa xác nhận đã thanh toán." :
        action === "cancel-proposal" || action === "reject" ? "Thao tác này thay đổi trạng thái hồ sơ và có thể không khôi phục được." :
          "Hãy kiểm tra chính xác hồ sơ và nội dung trước khi gửi.",
  ];
  return lines.join("\n");
}
function definitiveFirstRejection(error: unknown, attempts: number) {
  if (!(error instanceof AdminApiError) || attempts !== 1) return false;
  if (![400, 401, 403, 404, 409, 412, 422].includes(error.status ?? 0)) return false;
  return ["AUTH_REQUIRED", "CAPABILITY_REQUIRED", "RESOURCE_NOT_FOUND", "VALIDATION_FAILED", "VERSION_CONFLICT", "ETAG_MISMATCH", "INVALID_STATE", "DUPLICATE_RESOURCE", "BUSINESS_RULE_VIOLATION"].includes(error.backendCode ?? "");
}

export function FinanceCommandActions({ record, onSuccess, onConflict, onRefresh }: { record: RecordValue; onSuccess: () => void; onConflict: () => void; onRefresh: () => void }) {
  const status = useAuthStore((state) => state.status); const user = useAuthStore((state) => state.user);
  const actor = isCurrentAuthorization(status, user) ? currentFinanceActor() : null;
  const [action, setAction] = useState<Action | null>(null); const [reason, setReason] = useState(""); const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [confirmation, setConfirmation] = useState<Confirmation | null>(null); const [confirmOpen, setConfirmOpen] = useState(false);
  if (!actor) return null;
  const actorScope = actor.scope; const actorId = actor.actorId; const id = str(record.id); const version = num(record.version); const state = str(record.state); const kind = str(record.kind ?? record.proposalKind);
  const knownKind = kinds.has(kind); const execution = typeof record.proposalId === "string" && typeof record.approvalId === "string";
  const capability = kind.startsWith("PAYOUT") ? FINANCE_CAPABILITY.payoutExecute : FINANCE_CAPABILITY.refundExecute;
  const capabilities = new Set(actor.scope.split(":").at(-1)?.split(",") ?? []);
  const canApprove = capabilities.has(kind.startsWith("PAYOUT") ? FINANCE_CAPABILITY.payoutApprove : FINANCE_CAPABILITY.financialApprove);
  const resourceType = execution ? "executions" : "proposals";
  const unresolved = getUnresolvedFinanceIntent(actorScope, resourceType, id || null);
  const inquiryAlreadyPending = Boolean(getFinanceIntent(actorScope, "executions", id, "inquire-execution"));
  const inquiryAllowed = execution && ["UNKNOWN", "PROCESSING"].includes(state) && (!unresolved || unresolved.action === "submit-execution") && !inquiryAlreadyPending;
  const otherCommandUnresolved = Boolean(unresolved && !inquiryAllowed);

  async function confirm() {
    const pending = confirmation;
    if (!action || !pending || pending.action !== action || busy) return;
    const current = currentFinanceActor();
    if (!current || current.scope !== actorScope || !isFinanceAuthorizationGenerationCurrent(actorScope, pending.generation)) { setMessage("Phiên quyền đã thay đổi. Tải lại trang trước khi tiếp tục."); return; }
    if (pending.id !== id || pending.version !== version || pending.state !== state || pending.kind !== kind || !actionAllowed(action, record, current.actorId, kind)) { setMessage("Hồ sơ hoặc quyền đã thay đổi. Tải lại chi tiết trước khi tiếp tục."); onConflict(); return; }
    if (action === "submit-execution" && !canSubmitFinanceExecution(actorScope, id)) { setMessage("Lệnh này chưa đủ điều kiện gửi trong phiên hiện tại."); return; }
    const currentCapability = action === "approve" || action === "reject" || action === "request-evidence" ? (kind.startsWith("PAYOUT") ? FINANCE_CAPABILITY.payoutApprove : FINANCE_CAPABILITY.financialApprove) : capability;
    if (!capabilities.has(currentCapability) || hasBlockingFinanceIntent(actorScope, resourceType, id || null, action)) { setMessage("Đang có lệnh khác trên hồ sơ chưa được đối soát; chưa thể gửi thao tác này."); return; }
    let intent: ReturnType<typeof getOrCreateFinanceIntent>;
    try { intent = getOrCreateFinanceIntent(current, resourceType, id || null, action, pending.payload as Record<string, unknown>, version || null); }
    catch { setMessage("Đang có lệnh tài chính chưa được đối soát cho hồ sơ này. Không tạo khóa mới để gửi lại."); return; }
    if (["uncertain", "accepted", "conflict"].includes(intent.status)) { setMessage("Lệnh trước chưa có kết quả cuối cùng. Không gửi lại; hãy tra soát hoặc tải lại trạng thái."); return; }
    const release = acquireFinanceLock(intent); if (!release) { setMessage("Một lệnh khác trên hồ sơ này đang được xử lý."); return; }
    const dispatched = markFinanceIntentDispatched(intent); if (!dispatched) { release(); setMessage("Phiên quyền đã thay đổi. Tải lại trang trước khi tiếp tục."); return; }
    if (action === "submit-execution" && !canSubmitFinanceExecution(actorScope, id)) { release(); setMessage("Điều kiện gửi lệnh đã thay đổi. Tải lại chi tiết."); return; }
    setBusy(true); setMessage("");
    try {
      let result: unknown;
      const body = pending.payload as never;
      if (action === "update-proposal") result = await financeCommandUseCase.updateProposal(actorScope, kind, id, body, intent.key);
      else if (action === "submit-proposal") result = await financeCommandUseCase.submitProposal(actorScope, kind, id, body, intent.key);
      else if (action === "cancel-proposal") result = await financeCommandUseCase.cancelProposal(actorScope, kind, id, body, intent.key);
      else if (["approve", "reject", "request-evidence"].includes(action)) result = await financeCommandUseCase.decideProposal(actorScope, kind, id, body, intent.key);
      else if (action === "create-execution") result = await financeCommandUseCase.createExecution(actorScope, kind, body, intent.key);
      else if (action === "submit-execution") result = await financeCommandUseCase.submitExecution(actorScope, kind, id, body, intent.key);
      else result = await financeCommandUseCase.inquireExecution(actorScope, kind, id, body, intent.key);
      if (!isFinanceAuthorizationGenerationCurrent(dispatched.scope, dispatched.generation)) return;
      const resultState = result && typeof result === "object" && "state" in result ? str(result.state) : "";
      if (action === "create-execution" && result && typeof result === "object" && "id" in result && typeof result.id === "string") markFinanceExecutionCreated(dispatched, result.id);
      if (action === "submit-execution" || action === "inquire-execution") setFinanceIntentStatus(dispatched, "accepted");
      else clearFinanceIntent(dispatched);
      setMessage(action === "inquire-execution" && ["UNKNOWN", "PROCESSING", "SUBMITTING"].includes(resultState) ? "Tra soát đã được tiếp nhận và đang xử lý. Không gửi lại; hãy tải lại chi tiết để kiểm tra trạng thái." : action === "submit-execution" ? "Backend đã tiếp nhận lệnh chuyển tiền; kết quả cuối cùng chưa được xác nhận." : "Backend đã xác nhận thao tác theo hồ sơ.");
      setAction(null); setConfirmation(null); setConfirmOpen(false); setReason(""); setAmount(""); onSuccess();
    } catch (error) {
      if (!isFinanceAuthorizationGenerationCurrent(dispatched.scope, dispatched.generation)) return;
      if (error instanceof AdminApiError && error.backendCode === "REQUEST_IN_PROGRESS") setFinanceIntentStatus(dispatched, "accepted");
      else if (error instanceof AdminApiError && error.backendCode === "IDEMPOTENCY_CONFLICT") setFinanceIntentStatus(dispatched, "conflict");
      else if (error instanceof AdminApiError && (error.status === 409 || error.status === 412)) { if (definitiveFirstRejection(error, dispatched.attempts)) clearFinanceIntent(dispatched); else setFinanceIntentStatus(dispatched, "conflict"); onConflict(); }
      else if (definitiveFirstRejection(error, dispatched.attempts)) clearFinanceIntent(dispatched);
      else setFinanceIntentStatus(dispatched, "uncertain");
      setMessage(error instanceof AdminApiError ? `${error.message} Không tự gửi lại lệnh.` : "Chưa xác định được kết quả lệnh. Không tự gửi lại.");
    } finally { release(); if (isFinanceAuthorizationGenerationCurrent(dispatched.scope, dispatched.generation)) setBusy(false); }
  }

  function prepare(actionToPrepare: Action) {
    if (!actionAllowed(actionToPrepare, record, actorId, kind)) { setMessage("Thao tác không phù hợp với loại hồ sơ, trạng thái hoặc người thực hiện."); return; }
    if (actionToPrepare === "submit-execution" && !canSubmitFinanceExecution(actorScope, id)) { setMessage("Lệnh này chưa đủ điều kiện gửi trong phiên hiện tại."); return; }
    const payload = draftFor(actionToPrepare, record, reason, amount);
    if (!payload) { setMessage("Thông tin chưa đúng yêu cầu. Kiểm tra số tiền, lý do và bằng chứng."); return; }
    const cap = ["approve", "reject", "request-evidence"].includes(actionToPrepare) ? (kind.startsWith("PAYOUT") ? FINANCE_CAPABILITY.payoutApprove : FINANCE_CAPABILITY.financialApprove) : capability;
    if (!capabilities.has(cap) || hasBlockingFinanceIntent(actorScope, resourceType, id || null, actionToPrepare)) { setMessage("Đang có lệnh khác trên hồ sơ chưa được đối soát; chưa thể tiếp tục."); return; }
    setAction(actionToPrepare);
    setConfirmation(Object.freeze({ action: actionToPrepare, payload, id, version, state, kind, generation: financeAuthorizationGeneration(), description: confirmationDescription(actionToPrepare, record, payload, kind) }));
    setConfirmOpen(true);
  }

  const possible: Array<[Action, string]> = [];
  if (knownKind && !otherCommandUnresolved) {
    if (!execution && state === "DRAFT") possible.push(["update-proposal", actionLabels["update-proposal"]]);
    if (!execution && ["DRAFT", "NEEDS_EVIDENCE"].includes(state) && Array.isArray(record.evidenceIds) && record.evidenceIds.length > 0) possible.push(["submit-proposal", actionLabels["submit-proposal"]]);
    if (!execution && ["DRAFT", "PROPOSED", "PENDING_REVIEW", "NEEDS_EVIDENCE"].includes(state)) possible.push(["cancel-proposal", actionLabels["cancel-proposal"]]);
    if (!execution && state === "PENDING_REVIEW" && canApprove && str((record.maker as RecordValue | undefined)?.id) !== actor.actorId) possible.push(["approve", actionLabels.approve], ["reject", actionLabels.reject], ["request-evidence", actionLabels["request-evidence"]]);
    if (!execution && state === "APPROVED" && typeof record.approvalId === "string" && record.executionId == null) possible.push(["create-execution", actionLabels["create-execution"]]);
    if (execution && state === "READY" && canSubmitFinanceExecution(actorScope, id)) possible.push(["submit-execution", actionLabels["submit-execution"]]);
  }
  if (inquiryAllowed) possible.push(["inquire-execution", actionLabels["inquire-execution"]]);
  return <div className="space-y-3 border-t border-[var(--admin-border)] pt-4">
    {unresolved && <p role="status" className="text-sm text-[var(--admin-warning)]">Lệnh {actionLabels[unresolved.action as Action] ?? "tài chính"} đang ở trạng thái {unresolved.status === "pending" ? "đang xử lý" : unresolved.status === "accepted" ? "đã tiếp nhận" : unresolved.status === "conflict" ? "xung đột" : "chưa rõ kết quả"}. Không gửi thao tác xung đột hoặc tạo khóa mới.</p>}
    {unresolved?.action === "inquire-execution" && unresolved.status === "accepted" && <div className="flex flex-wrap items-center gap-2"><p role="status" className="text-sm text-[var(--admin-muted)]">Yêu cầu tra soát đang được xử lý. Có thể tải lại chi tiết; hệ thống không tự gửi lại yêu cầu.</p><Button size="sm" variant="outline" onClick={onRefresh}>Tải lại trạng thái</Button></div>}
    {possible.length > 0 && <div className="flex flex-wrap gap-2">{possible.map(([key, label]) => <Button key={key} size="sm" variant={key === "reject" || key === "cancel-proposal" ? "outline" : "primary"} onClick={() => { setAction(key); setReason(""); setAmount(typeof record.amount === "object" && record.amount && "amount" in record.amount ? str(record.amount.amount) : ""); setMessage(""); }}>{label}</Button>)}</div>}
    {execution && !knownKind && <p role="note" className="text-sm text-[var(--admin-muted)]">Không xác định được loại đề nghị liên quan; các thao tác bị khóa.</p>}
    {execution && state === "READY" && !canSubmitFinanceExecution(actorScope, id) && <p role="note" className="text-sm text-[var(--admin-muted)]">Lệnh đã có từ phiên trước. Để tránh gửi trùng, cần xác minh theo quy trình tài chính trước khi tiếp tục.</p>}
    {message && <p role="status" className="text-sm text-[var(--admin-muted)]">{message}</p>}
    <AdminConfirmDialog open={confirmOpen} onOpenChange={(open) => { if (!busy) { setConfirmOpen(open); if (!open) setConfirmation(null); } }} title={confirmation ? actionLabels[confirmation.action] : "Xác nhận thao tác tài chính"} description={confirmation?.description ?? "Đối chiếu hồ sơ trước khi xác nhận."} destructive={action === "reject" || action === "cancel-proposal"} confirmLabel="Xác nhận gửi" cancelLabel="Quay lại" pending={busy} onConfirm={() => void confirm()} />
    {action && <div className="grid gap-3 rounded border border-[var(--admin-border)] p-3">
      {action === "update-proposal" && <label className="grid gap-1 text-sm">Số tiền VND<input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-9 rounded border border-[var(--admin-border)] px-3" /></label>}
      <label className="grid gap-1 text-sm">Lý do (tối thiểu 10 ký tự)<textarea value={reason} onChange={(e) => setReason(e.target.value)} minLength={10} maxLength={1000} rows={3} className="rounded border border-[var(--admin-border)] p-3" /></label>
      <Button disabled={busy || reason.trim().length < 10 || (action === "update-proposal" && !/^\d+$/.test(amount))} onClick={() => prepare(action)}>Tiếp tục xác nhận</Button>
    </div>}
  </div>;
}
