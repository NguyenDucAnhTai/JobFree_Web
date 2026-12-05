import { z } from "zod";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import { adminApi } from "../../api/admin/adminApi.config.ts";
import { catalogCreateService, catalogDetailResponse, catalogHistoryQuery, catalogHistoryResponse, catalogListResponse, commandReceiptResponse, impactPreviewInput, impactPreviewResponse, serviceSchema, serviceVersionInput, serviceVersionSchema, versionCommandInput } from "../../api/admin/contracts/catalog.schema.ts";

const idSchema = z.string().uuid();
const keySchema = z.string().uuid().refine((value) => value !== "00000000-0000-0000-0000-000000000000");
function parsed<T extends z.ZodType>(schema: T, value: unknown) { const result = schema.safeParse(value); if (!result.success) throw new AdminApiError("Backend trả về dữ liệu không đúng hợp đồng.", "invalid-response"); return result.data; }
function commandHeaders(key: string, version?: number) { return { "Idempotency-Key": keySchema.parse(key), ...(version ? { "If-Match": `"v${z.number().int().positive().parse(version)}"` } : {}) }; }
export async function listServices(params: { sort?: string; search?: string; isActive?: boolean; from?: string; to?: string }, signal?: AbortSignal) { // CAT-001 GET /v1/internal/services
  return parsed(catalogListResponse(serviceSchema), await adminApi.request("GET", "services", { params, signal }));
}
export async function getService(id: string, signal?: AbortSignal) { // CAT-002 GET /v1/internal/services/{serviceId}
  const key = idSchema.parse(id); const result = parsed(catalogDetailResponse(serviceSchema), await adminApi.request("GET", `services/${key}`, { signal })); if (result.data.id !== key) throw new AdminApiError("Backend trả về sai dịch vụ.", "invalid-response"); return result.data;
}
export async function createService(body: unknown, key: string) { // CAT-003 POST /v1/internal/services
  const input = catalogCreateService.parse(body); const result = parsed(catalogDetailResponse(serviceSchema), await adminApi.request("POST", "services", { data: input, headers: commandHeaders(key) }));
  if (result.data.version !== 1 || result.data.name !== input.name) throw new AdminApiError("Kết quả tạo dịch vụ không khớp nội dung yêu cầu.", "invalid-response"); return result;
}
export async function serviceVersions(id: string, query: z.input<typeof catalogHistoryQuery>, signal?: AbortSignal) { // CAT-026 GET /v1/internal/services/{serviceId}/versions
  const key = idSchema.parse(id); const params = catalogHistoryQuery.parse(query); return parsed(catalogHistoryResponse(serviceVersionSchema), await adminApi.request("GET", `services/${key}/versions`, { params, signal }));
}
export async function getServiceVersion(id: string, versionId: string, signal?: AbortSignal) { // CAT-027 GET /v1/internal/services/{serviceId}/versions/{versionId}
  const key = idSchema.parse(id); const version = idSchema.parse(versionId); const result = parsed(catalogDetailResponse(serviceVersionSchema), await adminApi.request("GET", `services/${key}/versions/${version}`, { signal })); if (result.data.resourceId !== key || result.data.id !== version) throw new AdminApiError("Backend trả về sai phiên bản.", "invalid-response"); return result.data;
}
export async function createServiceVersion(id: string, body: unknown, key: string) { // CAT-028 POST /v1/internal/services/{serviceId}/versions
  const resource = idSchema.parse(id); const input = serviceVersionInput.parse(body); const result = parsed(catalogDetailResponse(serviceVersionSchema), await adminApi.request("POST", `services/${resource}/versions`, { data: input, headers: commandHeaders(key, input.expectedVersion) }));
  if (result.data.resourceId !== resource || result.data.version !== input.expectedVersion + 1) throw new AdminApiError("Backend trả về phiên bản dịch vụ không khớp yêu cầu.", "invalid-response"); return result;
}
export async function serviceImpactPreview(id: string, body: unknown, key: string, signal?: AbortSignal) { // CAT-005 POST /v1/internal/services/{serviceId}/impact-previews
  const resource = idSchema.parse(id); return parsed(impactPreviewResponse, await adminApi.request("POST", `services/${resource}/impact-previews`, { data: impactPreviewInput.parse(body), headers: commandHeaders(key), signal })).data;
}
export async function serviceCommand(id: string, body: unknown, key: string, targetVersion: number) { // CAT-004 POST /v1/internal/services/{serviceId}/commands
  const resource = idSchema.parse(id); const input = versionCommandInput.parse(body); const result = parsed(commandReceiptResponse, await adminApi.request("POST", `services/${resource}/commands`, { data: input, headers: commandHeaders(key, input.expectedVersion) })).data;
  const expectedResultVersion = input.action === "RESTORE" ? input.expectedVersion + 1 : z.number().int().positive().parse(targetVersion);
  if (result.resourceType !== "services" || result.resourceId !== resource || result.resultVersion !== expectedResultVersion) throw new AdminApiError("Kết quả lệnh không khớp dịch vụ hoặc phiên bản.", "invalid-response"); return result;
}
