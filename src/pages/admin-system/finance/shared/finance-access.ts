import { AdminApiError } from "@/api/admin/adminApiClient";
import { isCurrentAuthorization, useAuthStore } from "@/stores";

export const FINANCE_CAPABILITY = {
  paymentRead: "payment.reconcile",
  periodRead: "settlement.deterministic.execute",
  refundExecute: "refund.execute",
  payoutExecute: "payout.execute",
  receivableReconcile: "cash_receivable.reconcile",
  financialApprove: "financial_exception.approve",
  payoutApprove: "payout.dual_control.approve",
} as const;
const financeCapabilities = Object.values(FINANCE_CAPABILITY);
export type FinanceActor = Readonly<{ actorId: string; authSubject: string; sessionId: string; scope: string }>;

export function currentFinanceActor(): FinanceActor | null {
  const auth = useAuthStore.getState();
  if (!isCurrentAuthorization(auth.status, auth.user) || !auth.user) return null;
  const held = financeCapabilities.filter((capability) => auth.hasCapability(capability)).sort().join(",");
  return { actorId: auth.user.id, authSubject: auth.user.authSubject, sessionId: auth.user.sessionId, scope: `${auth.user.id}:${auth.user.authSubject}:${auth.user.sessionId}:${held}` };
}

export function assertFinanceAccess(scope: string, capabilities: string | readonly string[]) {
  const actor = currentFinanceActor(); const required = typeof capabilities === "string" ? [capabilities] : capabilities;
  if (!actor || actor.scope !== scope) throw new AdminApiError("Phiên quản trị tài chính không còn hợp lệ.", "authentication");
  const auth = useAuthStore.getState();
  if (!required.some((capability) => auth.hasCapability(capability))) throw new AdminApiError("Tài khoản chưa được cấp quyền cho thao tác tài chính này.", "forbidden");
  return actor;
}
