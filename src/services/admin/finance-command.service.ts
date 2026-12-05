import { z } from "zod";
import { adminApi } from "@/api/admin/adminApi.config";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { approvalSchema, commandReceiptSchema, executionActionSchema, executionCreateSchema, executionSchema, proposalActionSchema, proposalApprovalSchema, proposalCreateSchema, proposalSchema, proposalSubmitSchema, proposalUpdateSchema } from "@/api/admin/contracts/finance.schema";
import type { ExecutionActionRequest, ExecutionCreateRequest, ProposalActionRequest, ProposalApprovalRequest, ProposalCreateRequest, ProposalSubmitRequest, ProposalUpdateRequest } from "@/api/admin/contracts/finance.schema";

const idSchema = z.string().uuid();
const keySchema = z.string().uuid().refine((key) => key !== "00000000-0000-0000-0000-000000000000");
function parse<T>(schema: z.ZodType<T>, value: unknown): T { const result = schema.safeParse(value); if (!result.success) throw new AdminApiError("Backend trả về xác nhận tài chính không đúng hợp đồng.", "invalid-response"); return result.data; }
const responseSchema = <T extends z.ZodType>(data: T) => z.object({ data, meta: z.object({ traceId: z.string(), generatedAt: z.iso.datetime({ offset: true }) }).strict() }).strict();
function commandHeaders(key: string) { return { "Idempotency-Key": keySchema.parse(key) }; }
function receipt(value: unknown, resourceId: string, resultVersion: number) {
  const parsed = parse(responseSchema(commandReceiptSchema), value).data;
  if (parsed.status !== "APPLIED" || parsed.resourceType !== "proposals" || parsed.resourceId !== resourceId || parsed.resultVersion !== resultVersion + 1 || parsed.pollUrl !== null) throw new AdminApiError("Backend chưa xác nhận đúng kết quả đề nghị tài chính.", "invalid-response");
  return parsed;
}

export async function createProposal(request: ProposalCreateRequest, key: string) { // FIN-022 POST /v1/internal/proposals
  const body = parse(proposalCreateSchema, request); const value: unknown = await adminApi.request("POST", "proposals", { data: body, headers: commandHeaders(key) });
  const result = parse(responseSchema(proposalSchema), value).data;
  if (result.kind !== body.kind || result.sourceType !== body.sourceType || result.sourceId !== body.sourceId || result.amount.amount !== body.amount.amount || result.state !== "DRAFT") throw new AdminApiError("Đề nghị tạo mới không khớp dữ liệu đã gửi.", "invalid-response");
  return result;
}
export async function updateProposal(id: string, request: ProposalUpdateRequest, key: string) { // FIN-023 PATCH /v1/internal/proposals/{proposalId}
  const proposalId = idSchema.parse(id); const body = parse(proposalUpdateSchema, request); const value: unknown = await adminApi.request("PATCH", `proposals/${proposalId}`, { data: body, headers: commandHeaders(key) });
  const result = parse(responseSchema(proposalSchema), value).data;
  if (result.id !== proposalId || result.version <= body.expectedVersion || result.amount.amount !== body.amount.amount) throw new AdminApiError("Đề nghị cập nhật không khớp dữ liệu đã gửi.", "invalid-response");
  return result;
}
export async function submitProposal(id: string, request: ProposalSubmitRequest, key: string) { // FIN-024 POST /v1/internal/proposals/{proposalId}/submissions
  const proposalId = idSchema.parse(id); const body = parse(proposalSubmitSchema, request); const value: unknown = await adminApi.request("POST", `proposals/${proposalId}/submissions`, { data: body, headers: commandHeaders(key) }); return receipt(value, proposalId, body.expectedVersion);
}
export async function cancelProposal(id: string, request: ProposalActionRequest, key: string) { // FIN-025 POST /v1/internal/proposals/{proposalId}/cancellations
  const proposalId = idSchema.parse(id); const body = parse(proposalActionSchema, request); const value: unknown = await adminApi.request("POST", `proposals/${proposalId}/cancellations`, { data: body, headers: commandHeaders(key) }); return receipt(value, proposalId, body.expectedVersion);
}
export async function decideProposal(id: string, request: ProposalApprovalRequest, key: string) { // FIN-026 POST /v1/internal/proposals/{proposalId}/approvals
  const proposalId = idSchema.parse(id); const body = parse(proposalApprovalSchema, request); const value: unknown = await adminApi.request("POST", `proposals/${proposalId}/approvals`, { data: body, headers: commandHeaders(key) });
  const result = parse(responseSchema(approvalSchema), value).data; if (result.proposalId !== proposalId || result.decision !== body.decision || result.proposalVersion !== body.expectedVersion + 1) throw new AdminApiError("Quyết định duyệt chưa được xác nhận đúng đề nghị.", "invalid-response"); return result;
}
export async function createExecution(request: ExecutionCreateRequest, key: string) { // FIN-027 POST /v1/internal/executions
  const body = parse(executionCreateSchema, request); const value: unknown = await adminApi.request("POST", "executions", { data: body, headers: commandHeaders(key) });
  const result = parse(responseSchema(executionSchema), value).data; if (result.proposalId !== body.proposalId || result.approvalId !== body.approvalId || result.state !== "READY") throw new AdminApiError("Lệnh chuyển tiền chưa được xác nhận đúng đề nghị đã duyệt.", "invalid-response"); return result;
}
export async function submitExecution(id: string, request: ExecutionActionRequest, key: string) { // FIN-028 POST /v1/internal/executions/{executionId}/submissions
  const executionId = idSchema.parse(id); const body = parse(executionActionSchema, request); const value: unknown = await adminApi.request("POST", `executions/${executionId}/submissions`, { data: body, headers: commandHeaders(key) });
  const result = parse(responseSchema(executionSchema), value).data; if (result.id !== executionId || result.version <= body.expectedVersion || !["SUBMITTING", "PROCESSING"].includes(result.state)) throw new AdminApiError("Nhà cung cấp chưa xác nhận trạng thái lệnh chuyển tiền.", "invalid-response"); return result;
}
export async function inquireExecution(id: string, request: ExecutionActionRequest, key: string) { // FIN-029 POST /v1/internal/executions/{executionId}/inquiries
  const executionId = idSchema.parse(id); const body = parse(executionActionSchema, request); const value: unknown = await adminApi.request("POST", `executions/${executionId}/inquiries`, { data: body, headers: commandHeaders(key) });
  const result = parse(responseSchema(executionSchema), value).data; if (result.id !== executionId || result.version <= body.expectedVersion) throw new AdminApiError("Kết quả tra soát chưa khớp lệnh chuyển tiền.", "invalid-response"); return result;
}
