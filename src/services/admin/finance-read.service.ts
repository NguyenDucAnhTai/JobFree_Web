import { z } from "zod";
import { adminApi } from "@/api/admin/adminApi.config";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { executionDetailResponseSchema, executionsQuerySchema, executionsResponseSchema, financialPeriodDetailResponseSchema, financialPeriodsQuerySchema, financialPeriodsResponseSchema, financeRequestDetailResponseSchema, financeRequestsQuerySchema, financeRequestsResponseSchema, ledgerEntriesQuerySchema, ledgerEntriesResponseSchema, payableDetailResponseSchema, payablesQuerySchema, payablesResponseSchema, payoutBatchDetailResponseSchema, payoutBatchesQuerySchema, payoutBatchesResponseSchema, paymentDetailResponseSchema, paymentsQuerySchema, paymentsResponseSchema, periodChecksResponseSchema, proposalDetailResponseSchema, proposalsQuerySchema, proposalsResponseSchema, receivableDetailResponseSchema, receivablesQuerySchema, receivablesResponseSchema, reconciliationItemDetailResponseSchema, reconciliationItemsQuerySchema, reconciliationItemsResponseSchema, reconciliationRunDetailResponseSchema, transactionDetailResponseSchema, transactionsQuerySchema, transactionsResponseSchema } from "@/api/admin/contracts/finance.schema";
import type { ExecutionsQuery, FinancialPeriodsQuery, FinanceRequestsQuery, LedgerEntriesQuery, PayablesQuery, PaymentQuery, PayoutBatchesQuery, ProposalsQuery, ReceivablesQuery, ReconciliationItemsQuery, TransactionQuery } from "@/api/admin/contracts/finance.schema";

const idSchema = z.string().uuid();
function parse<T>(schema: z.ZodType<T>, value: unknown): T { const result = schema.safeParse(value); if (!result.success) throw new AdminApiError("Backend trả về dữ liệu tài chính không đúng hợp đồng.", "invalid-response"); return result.data; }
function assertResourceId(actual: string, expected: string) { if (actual !== expected) throw new AdminApiError("Backend trả về hồ sơ không khớp yêu cầu.", "invalid-response"); }

export async function listPayments(query: PaymentQuery, signal?: AbortSignal) { // FIN-001 GET /v1/internal/payments
  const value: unknown = await adminApi.request("GET", "payments", { params: paymentsQuerySchema.parse(query), signal }); return parse(paymentsResponseSchema, value);
}
export async function getPayment(id: string, signal?: AbortSignal) { // FIN-002 GET /v1/internal/payments/{paymentId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `payments/${key}`, { signal }); return parse(paymentDetailResponseSchema, value);
}
export async function listTransactions(query: TransactionQuery, signal?: AbortSignal) { // FIN-003 GET /v1/internal/transactions
  const value: unknown = await adminApi.request("GET", "transactions", { params: transactionsQuerySchema.parse(query), signal }); return parse(transactionsResponseSchema, value);
}
export async function getTransaction(id: string, signal?: AbortSignal) { // FIN-004 GET /v1/internal/transactions/{transactionId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `transactions/${key}`, { signal }); return parse(transactionDetailResponseSchema, value);
}
export async function listFinanceRequests(query: FinanceRequestsQuery, signal?: AbortSignal) { // FIN-007 GET /v1/internal/finance-requests
  const value: unknown = await adminApi.request("GET", "finance-requests", { params: financeRequestsQuerySchema.parse(query), signal }); return parse(financeRequestsResponseSchema, value);
}
export async function getFinanceRequest(id: string, signal?: AbortSignal) { // FIN-008 GET /v1/internal/finance-requests/{financeRequestId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `finance-requests/${key}`, { signal }); return parse(financeRequestDetailResponseSchema, value);
}
export async function listProposals(query: ProposalsQuery, signal?: AbortSignal) { // FIN-009 GET /v1/internal/proposals
  const value: unknown = await adminApi.request("GET", "proposals", { params: proposalsQuerySchema.parse(query), signal }); return parse(proposalsResponseSchema, value);
}
export async function getProposal(id: string, signal?: AbortSignal) { // FIN-010 GET /v1/internal/proposals/{proposalId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `proposals/${key}`, { signal }); return parse(proposalDetailResponseSchema, value);
}
export async function listExecutions(query: ExecutionsQuery, signal?: AbortSignal) { // FIN-011 GET /v1/internal/executions
  const value: unknown = await adminApi.request("GET", "executions", { params: executionsQuerySchema.parse(query), signal }); return parse(executionsResponseSchema, value);
}
export async function getExecution(id: string, signal?: AbortSignal) { // FIN-012 GET /v1/internal/executions/{executionId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `executions/${key}`, { signal }); return parse(executionDetailResponseSchema, value);
}
export async function listReceivables(query: ReceivablesQuery, signal?: AbortSignal) { // FIN-015 GET /v1/internal/receivables
  const value: unknown = await adminApi.request("GET", "receivables", { params: receivablesQuerySchema.parse(query), signal }); return parse(receivablesResponseSchema, value);
}
export async function getReceivable(id: string, signal?: AbortSignal) { // FIN-016 GET /v1/internal/receivables/{receivableId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `receivables/${key}`, { signal }); return parse(receivableDetailResponseSchema, value);
}
export async function listReconciliationItems(query: ReconciliationItemsQuery, signal?: AbortSignal) { // FIN-017 GET /v1/internal/reconciliation-items
  const value: unknown = await adminApi.request("GET", "reconciliation-items", { params: reconciliationItemsQuerySchema.parse(query), signal }); return parse(reconciliationItemsResponseSchema, value);
}
export async function getReconciliationItem(id: string, signal?: AbortSignal) { // FIN-018 GET /v1/internal/reconciliation-items/{reconciliationItemId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `reconciliation-items/${key}`, { signal }); return parse(reconciliationItemDetailResponseSchema, value);
}
export async function listLedgerEntries(query: LedgerEntriesQuery, signal?: AbortSignal) { // FIN-021 GET /v1/internal/ledger-entries
  const value: unknown = await adminApi.request("GET", "ledger-entries", { params: ledgerEntriesQuerySchema.parse(query), signal }); return parse(ledgerEntriesResponseSchema, value);
}
export async function getReconciliationRun(id: string, signal?: AbortSignal) { // FIN-034 GET /v1/internal/reconciliation-runs/{reconciliationRunId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `reconciliation-runs/${key}`, { signal }); return parse(reconciliationRunDetailResponseSchema, value);
}
export async function listPayables(query: PayablesQuery, signal?: AbortSignal) { // FIN-005 GET /v1/internal/payables
  const value: unknown = await adminApi.request("GET", "payables", { params: payablesQuerySchema.parse(query), signal }); return parse(payablesResponseSchema, value);
}
export async function getPayable(id: string, signal?: AbortSignal) { // FIN-006 GET /v1/internal/payables/{payableId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `payables/${key}`, { signal }); const response = parse(payableDetailResponseSchema, value); assertResourceId(response.data.id, key); return response;
}
export async function listPayoutBatches(query: PayoutBatchesQuery, signal?: AbortSignal) { // FIN-013 GET /v1/internal/payout-batches
  const value: unknown = await adminApi.request("GET", "payout-batches", { params: payoutBatchesQuerySchema.parse(query), signal }); return parse(payoutBatchesResponseSchema, value);
}
export async function getPayoutBatch(id: string, signal?: AbortSignal) { // FIN-014 GET /v1/internal/payout-batches/{payoutBatchId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `payout-batches/${key}`, { signal }); const response = parse(payoutBatchDetailResponseSchema, value); assertResourceId(response.data.id, key); return response;
}
export async function listFinancialPeriods(query: FinancialPeriodsQuery, signal?: AbortSignal) { // FIN-019 GET /v1/internal/periods
  const value: unknown = await adminApi.request("GET", "periods", { params: financialPeriodsQuerySchema.parse(query), signal }); return parse(financialPeriodsResponseSchema, value);
}
export async function getFinancialPeriod(id: string, signal?: AbortSignal) { // FIN-020 GET /v1/internal/periods/{periodId}
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `periods/${key}`, { signal }); const response = parse(financialPeriodDetailResponseSchema, value); assertResourceId(response.data.id, key); return response;
}
export async function getPeriodChecks(id: string, signal?: AbortSignal) { // FIN-036 GET /v1/internal/periods/{periodId}/checks
  const key = idSchema.parse(id); const value: unknown = await adminApi.request("GET", `periods/${key}/checks`, { signal }); const response = parse(periodChecksResponseSchema, value); assertResourceId(response.data.periodId, key); return response;
}
export async function getPeriodCheckRun(periodId: string, runId: string, signal?: AbortSignal) { // FIN-038 GET /v1/internal/periods/{periodId}/check-runs/{checksRunId}
  const periodKey = idSchema.parse(periodId); const runKey = idSchema.parse(runId); const value: unknown = await adminApi.request("GET", `periods/${periodKey}/check-runs/${runKey}`, { signal }); const response = parse(periodChecksResponseSchema, value); assertResourceId(response.data.periodId, periodKey); assertResourceId(response.data.id, runKey); return response;
}
