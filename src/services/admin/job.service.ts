import { z } from "zod";
import { adminApi } from "@/api/admin/adminApi.config.ts";
import { AdminApiError } from "@/api/admin/adminApiClient.ts";
import {
  jobAssignmentOfferRequestSchema,
  jobAssignmentResponseSchema,
  jobAssignmentWithdrawRequestSchema,
  jobAssignmentsQuerySchema,
  jobAssignmentsResponseSchema,
  jobCandidatesQuerySchema,
  jobCandidatesResponseSchema,
  jobDetailResponseSchema,
  jobEventsQuerySchema,
  jobEventsResponseSchema,
  jobFilterOptionsResponseSchema,
  jobStateTabsQuerySchema,
  jobStateTabsResponseSchema,
  jobTransitionRequestSchema,
  jobTransitionResponseSchema,
  jobsQuerySchema,
  jobsResponseSchema,
} from "@/api/admin/contracts/job-management.schema";
import type {
  JobAssignmentsQuery,
  JobCandidatesQuery,
  JobEventsQuery,
  JobsQuery,
  JobStateTabsQuery,
  JobAssignmentOfferRequest,
  JobAssignmentWithdrawRequest,
  JobTransitionRequest,
} from "@/api/admin/contracts/job-management.schema";

const uuid = z.string().uuid();
const idempotencyKeySchema = uuid.refine((value) => value !== "00000000-0000-0000-0000-000000000000");

function parseResponse<T>(schema: z.ZodType<T>, response: unknown): T {
  const parsed = schema.safeParse(response);
  if (!parsed.success) throw new AdminApiError("Backend trả về dữ liệu không đúng hợp đồng.", "invalid-response");
  return parsed.data;
}

function parseId(value: string, label: string) {
  const parsed = uuid.safeParse(value);
  if (!parsed.success) throw new AdminApiError(`${label} không hợp lệ.`, "validation");
  return parsed.data;
}

function commandHeaders(key: string, version: number) {
  const parsedKey = idempotencyKeySchema.safeParse(key);
  const parsedVersion = z.number().int().min(1).safeParse(version);
  if (!parsedKey.success || !parsedVersion.success) throw new AdminApiError("Thông tin xác nhận thao tác không hợp lệ.", "validation");
  return { "Idempotency-Key": parsedKey.data, "If-Match": `"v${parsedVersion.data}"` };
}

// OPS-002 — Search jobs using Backend filtering, sorting and page-number pagination.
export async function getJobs(query: JobsQuery, signal?: AbortSignal) {
  const params = jobsQuerySchema.parse(query);
  const response: unknown = await adminApi.request("GET", "jobs", { params, signal });
  return parseResponse(jobsResponseSchema, response);
}

// OPS-003 — Get the current job detail, including its committed financial snapshot.
export async function getJobDetail(jobId: string, signal?: AbortSignal) {
  const id = parseId(jobId, "Mã ca làm");
  const response: unknown = await adminApi.request("GET", `jobs/${id}`, { signal });
  const parsed = parseResponse(jobDetailResponseSchema, response);
  if (parsed.data.id !== id) throw new AdminApiError("Backend trả về ca làm không khớp.", "invalid-response");
  return parsed;
}

// OPS-004 — Read the job's cursor-paginated event history.
export async function getJobEvents(jobId: string, query: JobEventsQuery, signal?: AbortSignal) {
  const id = parseId(jobId, "Mã ca làm");
  const params = jobEventsQuerySchema.parse(query);
  const response: unknown = await adminApi.request("GET", `jobs/${id}/events`, { params, signal });
  return parseResponse(jobEventsResponseSchema, response);
}

// OPS-005 — Submit a confirmed state transition with expected version, ETag and idempotency key.
export async function transitionJob(jobId: string, request: JobTransitionRequest, idempotencyKey: string, signal?: AbortSignal) {
  const id = parseId(jobId, "Mã ca làm");
  const body = jobTransitionRequestSchema.parse(request);
  const response: unknown = await adminApi.request("POST", `jobs/${id}/transitions`, {
    data: body,
    headers: commandHeaders(idempotencyKey, body.expectedVersion),
    signal,
  });
  const parsed = parseResponse(jobTransitionResponseSchema, response);
  if (parsed.data.resourceId !== id || parsed.data.resourceType !== "jobs") {
    throw new AdminApiError("Backend chưa xác nhận đúng kết quả thao tác trên ca làm.", "invalid-response");
  }
  return parsed.data;
}

// OPS-006 — Read Backend-ranked candidates; eligibility and rule versions remain Backend-owned.
export async function getJobCandidates(jobId: string, query: JobCandidatesQuery, signal?: AbortSignal) {
  const id = parseId(jobId, "Mã ca làm");
  const params = jobCandidatesQuerySchema.parse(query);
  const response: unknown = await adminApi.request("GET", `jobs/${id}/candidates`, { params, signal });
  return parseResponse(jobCandidatesResponseSchema, response);
}

// OPS-007 — Create an Admin offer; the response must confirm OFFERED, not Worker acceptance.
export async function offerJobAssignment(jobId: string, request: JobAssignmentOfferRequest, idempotencyKey: string, signal?: AbortSignal) {
  const id = parseId(jobId, "Mã ca làm");
  const body = jobAssignmentOfferRequestSchema.parse(request);
  const response: unknown = await adminApi.request("POST", `jobs/${id}/assignments`, {
    data: body,
    headers: commandHeaders(idempotencyKey, body.expectedVersion),
    signal,
  });
  const parsed = parseResponse(jobAssignmentResponseSchema, response);
  if (parsed.data.jobId !== id || parsed.data.workerId !== body.workerId || parsed.data.state !== "OFFERED" || parsed.data.source !== "ADMIN") {
    throw new AdminApiError("Backend chưa xác nhận đúng đề nghị nhận ca.", "invalid-response");
  }
  return parsed.data;
}

// OPS-008 — Read one assignment and validate it belongs to the requested job.
export async function getJobAssignment(jobId: string, assignmentId: string, signal?: AbortSignal) {
  const job = parseId(jobId, "Mã ca làm");
  const assignment = parseId(assignmentId, "Mã đề nghị");
  const response: unknown = await adminApi.request("GET", `jobs/${job}/assignments/${assignment}`, { signal });
  const parsed = parseResponse(jobAssignmentResponseSchema, response);
  if (parsed.data.jobId !== job || parsed.data.id !== assignment) {
    throw new AdminApiError("Backend trả về đề nghị không khớp với ca làm.", "invalid-response");
  }
  return parsed.data;
}

// OPS-009 — Read all assignments returned for a job (Backend caps this collection).
export async function getJobAssignments(jobId: string, query: JobAssignmentsQuery, signal?: AbortSignal) {
  const id = parseId(jobId, "Mã ca làm");
  const params = jobAssignmentsQuerySchema.parse(query);
  const response: unknown = await adminApi.request("GET", `jobs/${id}/assignments`, { params, signal });
  const parsed = parseResponse(jobAssignmentsResponseSchema, response);
  if (parsed.data.some((item) => item.jobId !== id)) throw new AdminApiError("Backend trả về đề nghị không thuộc ca làm.", "invalid-response");
  return parsed;
}

// OPS-010 — Withdraw an eligible Admin offer using its current assignment version.
export async function withdrawJobAssignment(
  jobId: string,
  assignmentId: string,
  request: JobAssignmentWithdrawRequest,
  idempotencyKey: string,
  signal?: AbortSignal,
) {
  const job = parseId(jobId, "Mã ca làm");
  const assignment = parseId(assignmentId, "Mã đề nghị");
  const body = jobAssignmentWithdrawRequestSchema.parse(request);
  const response: unknown = await adminApi.request("POST", `jobs/${job}/assignments/${assignment}/withdrawals`, {
    data: body,
    headers: commandHeaders(idempotencyKey, body.expectedVersion),
    signal,
  });
  const parsed = parseResponse(jobAssignmentResponseSchema, response);
  if (parsed.data.jobId !== job || parsed.data.id !== assignment || parsed.data.state !== "CANCELLED") {
    throw new AdminApiError("Backend chưa xác nhận việc thu hồi đề nghị.", "invalid-response");
  }
  return parsed.data;
}

// OPS-011 — Read state-tab labels and counts from Backend; a null count stays unavailable.
export async function getJobStateTabs(query: JobStateTabsQuery, signal?: AbortSignal) {
  const params = jobStateTabsQuerySchema.parse(query);
  const response: unknown = await adminApi.request("GET", "jobs/state-tabs", { params, signal });
  return parseResponse(jobStateTabsResponseSchema, response);
}

// OPS-012 — Read the service choices for the Jobs filters.
export async function getJobServiceOptions(signal?: AbortSignal) {
  const response: unknown = await adminApi.request("GET", "jobs/filter-options/services", { signal });
  return parseResponse(jobFilterOptionsResponseSchema, response);
}

// OPS-013 — Read the region choices for the Jobs filters.
export async function getJobRegionOptions(signal?: AbortSignal) {
  const response: unknown = await adminApi.request("GET", "jobs/filter-options/regions", { signal });
  return parseResponse(jobFilterOptionsResponseSchema, response);
}
