import type { CaseCreateRequest, CaseItem, CaseTransitionRequest } from "@/api/admin/contracts/case-management.schema";

export const caseStates = ["OPEN", "ASSIGNED", "AWAITING_EVIDENCE", "ESCALATED", "ACTION_PENDING", "RESOLVED", "DISMISSED"] as const;
export const caseStateLabels: Record<(typeof caseStates)[number], string> = { OPEN: "Mở", ASSIGNED: "Đã giao", AWAITING_EVIDENCE: "Chờ bằng chứng", ESCALATED: "Đã chuyển cấp", ACTION_PENDING: "Chờ xử lý", RESOLVED: "Đã giải quyết", DISMISSED: "Đã đóng" };
export const caseSeverities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export const caseSeverityLabels = { LOW: "Thấp", MEDIUM: "Trung bình", HIGH: "Cao", CRITICAL: "Nghiêm trọng" } as const;
export const caseTypes = ["SUPPORT", "VERIFICATION_REVIEW", "CHECK_IN_REVIEW", "INCIDENT", "NO_SHOW_APPEAL", "COMPLETION_CONFIRMATION", "PAYMENT_RECONCILIATION", "PAYOUT_EXCEPTION", "FINANCIAL_EXCEPTION", "IDENTITY_SECURITY", "BLOCK_APPEAL", "CASH_PAYMENT_DISPUTE", "EMPLOYER_NON_PAYMENT", "WORKER_RECEIVABLE"] as const;
export const caseTypeLabels: Record<(typeof caseTypes)[number], string> = { SUPPORT: "Hỗ trợ", VERIFICATION_REVIEW: "Rà soát xác minh", CHECK_IN_REVIEW: "Rà soát chấm công", INCIDENT: "Sự cố", NO_SHOW_APPEAL: "Khiếu nại vắng mặt", COMPLETION_CONFIRMATION: "Xác nhận hoàn thành", PAYMENT_RECONCILIATION: "Đối soát thanh toán", PAYOUT_EXCEPTION: "Ngoại lệ chi trả", FINANCIAL_EXCEPTION: "Ngoại lệ tài chính", IDENTITY_SECURITY: "An toàn danh tính", BLOCK_APPEAL: "Khiếu nại chặn tài khoản", CASH_PAYMENT_DISPUTE: "Tranh chấp thanh toán tiền mặt", EMPLOYER_NON_PAYMENT: "Nhà tuyển dụng chưa thanh toán", WORKER_RECEIVABLE: "Khoản phải thu của người lao động" };
export const caseTransitions = [
  { value: "REQUEST_EVIDENCE", label: "Yêu cầu bổ sung bằng chứng", states: ["OPEN", "ASSIGNED", "ESCALATED"] },
  { value: "ESCALATE", label: "Chuyển cấp xử lý", states: ["OPEN", "ASSIGNED", "AWAITING_EVIDENCE"] },
  { value: "DISMISS", label: "Đóng hồ sơ", states: ["OPEN", "ASSIGNED", "AWAITING_EVIDENCE", "ESCALATED"] },
] as const;

export type CaseActor = Readonly<{ actorId: string; authSubject: string; sessionId: string }>;
export type CaseIntent<TPayload> = Readonly<CaseActor & { caseId: string | null; action: string; intentGroup: string; payload: Readonly<TPayload>; expectedVersion: number | null; key: string; generation: number; attempts: number; status: "pending" | "uncertain" | "conflict" }>;
export type AnyCaseIntent = CaseIntent<CaseCreateRequest | CaseTransitionRequest>;
const intents = new Map<string, AnyCaseIntent>();
const locks = new Set<string>();
const intentListeners = new Set<() => void>();
let intentRevision = 0;
let activeScope = "";
let generation = 0;

function notifyIntentChange() { intentRevision += 1; intentListeners.forEach((listener) => listener()); }
export function subscribeCaseIntents(listener: () => void) { intentListeners.add(listener); return () => intentListeners.delete(listener); }
export function getCaseIntentRevision() { return intentRevision; }

export const actorScope = (actor: CaseActor) => `${actor.actorId}:${actor.authSubject}:${actor.sessionId}`;
const intentId = (scope: string, caseId: string | null, action: string) => `${scope}:${caseId ?? "new-case"}:${action}`;
export function setActiveCaseIntentScope(scope: string) {
  if (activeScope === scope) return;
  activeScope = scope; generation += 1;
  for (const [id, intent] of intents) if (actorScope(intent) !== scope) intents.delete(id);
  for (const id of locks) if (!id.startsWith(`${scope}:`)) locks.delete(id);
  notifyIntentChange();
}
export function getCaseIntent(scope: string, caseId: string | null, intentGroup: string) { return scope === activeScope ? intents.get(intentId(scope, caseId, intentGroup)) : undefined; }
export function getOrCreateCaseIntent<TPayload extends object>(actor: CaseActor, caseId: string | null, action: string, payload: TPayload, expectedVersion: number | null, intentGroup = action): CaseIntent<TPayload> {
  const scope = actorScope(actor); if (scope !== activeScope) throw new Error("Authorization scope changed.");
  const id = intentId(scope, caseId, intentGroup); const normalized = Object.freeze({ ...payload }); const existing = intents.get(id);
  if (existing) {
    if (JSON.stringify(existing.payload) !== JSON.stringify(normalized) || existing.expectedVersion !== expectedVersion) throw new Error("An unresolved case command already exists for this record.");
    return existing as CaseIntent<TPayload>;
  }
  const intent: CaseIntent<TPayload> = Object.freeze({ ...actor, caseId, action, intentGroup, payload: normalized, expectedVersion, key: crypto.randomUUID(), generation, attempts: 0, status: "pending" }); intents.set(id, intent as AnyCaseIntent); notifyIntentChange(); return intent;
}
function isCurrentIntent(intent: AnyCaseIntent) { return intent.generation === generation && actorScope(intent) === activeScope && intents.get(intentId(actorScope(intent), intent.caseId, intent.intentGroup))?.key === intent.key; }
export function updateCaseIntent(intent: AnyCaseIntent, status: AnyCaseIntent["status"]) { if (!isCurrentIntent(intent)) return; const id = intentId(actorScope(intent), intent.caseId, intent.intentGroup); const current = intents.get(id)!; intents.set(id, Object.freeze({ ...current, status })); notifyIntentChange(); }
export function markCaseIntentDispatched(intent: AnyCaseIntent) { if (!isCurrentIntent(intent)) return null; const updated = Object.freeze({ ...intent, attempts: intent.attempts + 1 }); intents.set(intentId(actorScope(intent), intent.caseId, intent.intentGroup), updated); notifyIntentChange(); return updated; }
export function clearCaseIntent(intent: AnyCaseIntent) { if (isCurrentIntent(intent) && intents.delete(intentId(actorScope(intent), intent.caseId, intent.intentGroup))) notifyIntentChange(); }
export function acquireCaseMutationLock(intent: AnyCaseIntent) { if (!isCurrentIntent(intent)) return null; const id = intentId(actorScope(intent), intent.caseId, intent.intentGroup); if (locks.has(id)) return null; locks.add(id); return () => locks.delete(id); }
export function isCaseTransitionAllowed(item: Pick<CaseItem, "state">, action: string) { return caseTransitions.some((candidate) => candidate.value === action && (candidate.states as readonly string[]).includes(item.state)); }
export function caseEventLabel(value: string) { return ({ ASSIGNMENT: "Phân công", STATUSCHANGE: "Cập nhật trạng thái", NOTE: "Ghi chú", FINDING: "Kết quả giải quyết", EVIDENCEREQUEST: "Yêu cầu bằng chứng", ESCALATION: "Chuyển cấp" } as Record<string, string>)[value] ?? "Cập nhật hồ sơ"; }
