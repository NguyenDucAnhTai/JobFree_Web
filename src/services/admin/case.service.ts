import { z } from "zod";
import { adminApi } from "@/api/admin/adminApi.config";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { caseAssignmentRequestSchema, caseCommandResponseSchema, caseCreateRequestSchema, caseDetailResponseSchema, caseEventsResponseSchema, caseFindingRequestSchema, caseListResponseSchema, caseTransitionRequestSchema, casesQuerySchema } from "@/api/admin/contracts/case-management.schema";
import type { CaseAssignmentRequest, CaseCreateRequest, CaseFindingRequest, CasesQuery, CaseTransitionRequest } from "@/api/admin/contracts/case-management.schema";

const idSchema = z.string().uuid();
const keySchema = z.string().uuid().refine((value) => value !== "00000000-0000-0000-0000-000000000000");
function parse<T>(schema: z.ZodType<T>, value: unknown): T { const result = schema.safeParse(value); if (!result.success) throw new AdminApiError("Backend trả về dữ liệu không đúng hợp đồng.", "invalid-response"); return result.data; }
function headers(key: string, version: number) { const k = keySchema.parse(key); const v = z.number().int().positive().parse(version); return { "Idempotency-Key": k, "If-Match": `"v${v}"` }; }

export async function getCases(query: CasesQuery, signal?: AbortSignal) {
  // CASE-001: GET /v1/internal/cases
  const response: unknown = await adminApi.request("GET", "cases", { params: casesQuerySchema.parse(query), signal });
  return parse(caseListResponseSchema, response);
}
export async function getCaseDetail(caseId: string, signal?: AbortSignal) {
  // CASE-003: GET /v1/internal/cases/{caseId}
  const id = idSchema.parse(caseId); const response: unknown = await adminApi.request("GET", `cases/${id}`, { signal });
  const result = parse(caseDetailResponseSchema, response); if (result.data.id !== id) throw new AdminApiError("Backend trả về vụ việc không khớp.", "invalid-response"); return result;
}
export async function getCaseEvents(caseId: string, cursor?: string, signal?: AbortSignal) {
  // CASE-004: GET /v1/internal/cases/{caseId}/events
  const id = idSchema.parse(caseId); const response: unknown = await adminApi.request("GET", `cases/${id}/events`, { params: cursor ? { cursor } : undefined, signal });
  return parse(caseEventsResponseSchema, response);
}
export async function createCase(request: CaseCreateRequest, key: string, signal?: AbortSignal) {
  // CASE-002: POST /v1/internal/cases
  const body = parse(caseCreateRequestSchema, request); const response: unknown = await adminApi.request("POST", "cases", { data: body, headers: { "Idempotency-Key": keySchema.parse(key) }, signal }); return parse(caseDetailResponseSchema, response);
}
export async function assignCase(caseId: string, request: CaseAssignmentRequest, key: string, signal?: AbortSignal) {
  // CASE-005: POST /v1/internal/cases/{caseId}/assignments
  const id = idSchema.parse(caseId); const body = parse(caseAssignmentRequestSchema, request);
  const response: unknown = await adminApi.request("POST", `cases/${id}/assignments`, { data: body, headers: headers(key, body.expectedVersion), signal }); return parse(caseCommandResponseSchema, response);
}
export async function addCaseFinding(caseId: string, request: CaseFindingRequest, key: string, signal?: AbortSignal) {
  // CASE-006: POST /v1/internal/cases/{caseId}/findings
  const id = idSchema.parse(caseId); const body = parse(caseFindingRequestSchema, request); const response: unknown = await adminApi.request("POST", `cases/${id}/findings`, { data: body, headers: headers(key, body.expectedVersion), signal }); return parse(caseCommandResponseSchema, response);
}
export async function transitionCase(caseId: string, request: CaseTransitionRequest, key: string, signal?: AbortSignal) {
  // CASE-007: POST /v1/internal/cases/{caseId}/transitions
  const id = idSchema.parse(caseId); const body = parse(caseTransitionRequestSchema, request); const response: unknown = await adminApi.request("POST", `cases/${id}/transitions`, { data: body, headers: headers(key, body.expectedVersion), signal }); return parse(caseCommandResponseSchema, response);
}
