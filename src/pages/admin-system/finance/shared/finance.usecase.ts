import { FINANCE_CAPABILITY, assertFinanceAccess, currentFinanceActor } from "./finance-access";
import type { FinanceActor } from "./finance-access";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { financeDataService } from "./finance-data.service";
import type { ExecutionActionRequest, ExecutionCreateRequest, ProposalActionRequest, ProposalApprovalRequest, ProposalSubmitRequest, ProposalUpdateRequest } from "@/api/admin/contracts/finance.schema";
import type { ExecutionsQuery, FinancialPeriodsQuery, FinanceRequestsQuery, PayablesQuery, PaymentQuery, PayoutBatchesQuery, ProposalsQuery, ReceivablesQuery, ReconciliationItemsQuery, TransactionQuery } from "@/api/admin/contracts/finance.schema";

export const paymentsUseCase = {
  list(scope: string, query: PaymentQuery, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.paymentRead); return financeDataService.payments(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.paymentRead); return financeDataService.payment(id, signal); },
};
export const transactionsUseCase = {
  list(scope: string, query: TransactionQuery, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.paymentRead); return financeDataService.transactions(query, signal); },
  async detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.paymentRead); const [record, ledger] = await Promise.all([financeDataService.transaction(id, signal), financeDataService.ledger({ sort: "id", transactionId: id }, signal)]); return { ...record, ledgerEntries: ledger }; },
};
export const financeRequestsUseCase = {
  list(scope: string, query: FinanceRequestsQuery, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.refundExecute); return financeDataService.financeRequests(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.refundExecute); return financeDataService.financeRequest(id, signal); },
};
export const proposalsUseCase = {
  list(scope: string, query: ProposalsQuery, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.refundExecute, FINANCE_CAPABILITY.payoutExecute]); return financeDataService.proposals(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.refundExecute, FINANCE_CAPABILITY.payoutExecute]); return financeDataService.proposal(id, signal); },
};
export const executionsUseCase = {
  list(scope: string, query: ExecutionsQuery, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.refundExecute, FINANCE_CAPABILITY.payoutExecute]); return financeDataService.executions(query, signal); },
  async detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.refundExecute, FINANCE_CAPABILITY.payoutExecute]); const execution = await financeDataService.execution(id, signal); const proposal = await financeDataService.proposal(execution.proposalId, signal); if (proposal.executionId !== execution.id || proposal.approvalId !== execution.approvalId) throw new AdminApiError("Lệnh chuyển tiền không khớp với đề nghị đã duyệt.", "invalid-response"); return { ...execution, proposalKind: proposal.kind }; },
};
export const receivablesUseCase = {
  list(scope: string, query: ReceivablesQuery, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.receivableReconcile); return financeDataService.receivables(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.receivableReconcile); return financeDataService.receivable(id, signal); },
};
export const payablesUseCase = {
  list(scope: string, query: PayablesQuery, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.payoutExecute); return financeDataService.payables(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.payoutExecute); return financeDataService.payable(id, signal); },
};
export const payoutBatchesUseCase = {
  list(scope: string, query: PayoutBatchesQuery, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.payoutExecute); return financeDataService.payoutBatches(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.payoutExecute); return financeDataService.payoutBatch(id, signal); },
};
export const financialPeriodsUseCase = {
  list(scope: string, query: FinancialPeriodsQuery, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.paymentRead, FINANCE_CAPABILITY.periodRead]); return financeDataService.financialPeriods(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.paymentRead, FINANCE_CAPABILITY.periodRead]); return financeDataService.financialPeriod(id, signal); },
  checks(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.paymentRead, FINANCE_CAPABILITY.periodRead]); return financeDataService.periodChecks(id, signal); },
  checkRun(scope: string, periodId: string, runId: string, signal?: AbortSignal) { assertFinanceAccess(scope, [FINANCE_CAPABILITY.paymentRead, FINANCE_CAPABILITY.periodRead]); return financeDataService.periodCheckRun(periodId, runId, signal); },
};
export const reconciliationUseCase = {
  list(scope: string, query: ReconciliationItemsQuery, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.paymentRead); return financeDataService.reconciliation(query, signal); },
  detail(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.paymentRead); return financeDataService.reconciliationItem(id, signal); },
  run(scope: string, id: string, signal?: AbortSignal) { assertFinanceAccess(scope, FINANCE_CAPABILITY.paymentRead); return financeDataService.reconciliationRun(id, signal); },
};

export function financeActor(): FinanceActor | null {
  return currentFinanceActor();
}

const capabilityForKind = (kind: string) => {
  if (["REFUND", "ADJUSTMENT"].includes(kind)) return FINANCE_CAPABILITY.refundExecute;
  if (["PAYOUT_EXCEPTION", "PAYOUT_BATCH"].includes(kind)) return FINANCE_CAPABILITY.payoutExecute;
  return null;
};
export const financeCommandUseCase = {
  updateProposal(scope: string, kind: string, id: string, body: ProposalUpdateRequest, key: string) { const capability = capabilityForKind(kind); if (!capability) throw new Error("Unknown proposal kind."); assertFinanceAccess(scope, capability); return financeDataService.updateProposal(id, body, key); },
  submitProposal(scope: string, kind: string, id: string, body: ProposalSubmitRequest, key: string) { const capability = capabilityForKind(kind); if (!capability) throw new Error("Unknown proposal kind."); assertFinanceAccess(scope, capability); return financeDataService.submitProposal(id, body, key); },
  cancelProposal(scope: string, kind: string, id: string, body: ProposalActionRequest, key: string) { const capability = capabilityForKind(kind); if (!capability) throw new Error("Unknown proposal kind."); assertFinanceAccess(scope, capability); return financeDataService.cancelProposal(id, body, key); },
  decideProposal(scope: string, kind: string, id: string, body: ProposalApprovalRequest, key: string) { const capability = kind.startsWith("PAYOUT") ? FINANCE_CAPABILITY.payoutApprove : ["REFUND", "ADJUSTMENT"].includes(kind) ? FINANCE_CAPABILITY.financialApprove : null; if (!capability) throw new Error("Unknown proposal kind."); assertFinanceAccess(scope, capability); return financeDataService.decideProposal(id, body, key); },
  createExecution(scope: string, kind: string, body: ExecutionCreateRequest, key: string) { const capability = capabilityForKind(kind); if (!capability) throw new Error("Unknown proposal kind."); assertFinanceAccess(scope, capability); return financeDataService.createExecution(body, key); },
  submitExecution(scope: string, kind: string, id: string, body: ExecutionActionRequest, key: string) { const capability = capabilityForKind(kind); if (!capability) throw new Error("Unknown proposal kind."); assertFinanceAccess(scope, capability); return financeDataService.submitExecution(id, body, key); },
  inquireExecution(scope: string, kind: string, id: string, body: ExecutionActionRequest, key: string) { const capability = capabilityForKind(kind); if (!capability) throw new Error("Unknown proposal kind."); assertFinanceAccess(scope, capability); return financeDataService.inquireExecution(id, body, key); },
};
