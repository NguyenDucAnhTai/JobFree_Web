import { z } from "zod";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import { adminApi } from "../../api/admin/adminApi.config.ts";
import { catalogDetailResponse, catalogHistoryQuery, catalogHistoryResponse, catalogListResponse, commandReceiptResponse, impactPreviewInput, impactPreviewResponse, priorityTierSchema, priorityTierInput, priorityTierVersionInput, versionCommandInput } from "../../api/admin/contracts/catalog.schema.ts";
const idSchema = z.string().uuid(); const keySchema = idSchema.refine((value) => value !== "00000000-0000-0000-0000-000000000000");
function parsed<T extends z.ZodType>(schema: T, value: unknown) { const result = schema.safeParse(value); if (!result.success) throw new AdminApiError("Backend trả về dữ liệu không đúng hợp đồng.", "invalid-response"); return result.data; }
function headers(key: string, version?: number) { return { "Idempotency-Key": keySchema.parse(key), ...(version ? { "If-Match": `"v${z.number().int().positive().parse(version)}"` } : {}) }; }
export async function listPriorityTiers(params: { sort?: string; search?: string; state?: string; from?: string; to?: string }, signal?: AbortSignal) { // CAT-011 GET /v1/internal/priority-tiers
  return parsed(catalogListResponse(priorityTierSchema), await adminApi.request("GET", "priority-tiers", { params, signal }));
}
export async function getPriorityTier(id: string, signal?: AbortSignal) { // CAT-012 GET /v1/internal/priority-tiers/{priorityTierId}
  const key=idSchema.parse(id); const result=parsed(catalogDetailResponse(priorityTierSchema), await adminApi.request("GET", `priority-tiers/${key}`, { signal })); if(result.data.resourceId!==key) throw new AdminApiError("Backend trả về sai mức ưu tiên.","invalid-response"); return result.data;
}
export async function createPriorityTier(body: unknown,key:string) { // CAT-013 POST /v1/internal/priority-tiers
  const input=priorityTierInput.parse(body);const result=parsed(catalogDetailResponse(priorityTierSchema),await adminApi.request("POST","priority-tiers",{data:input,headers:headers(key)}));if(result.data.version!==1||result.data.name!==input.name||result.data.fee.amount!==input.fee.amount||result.data.timeoutSeconds!==input.timeoutSeconds)throw new AdminApiError("Kết quả tạo mức ưu tiên không khớp yêu cầu.","invalid-response");return result;
}
export async function priorityTierVersions(id:string,query:z.input<typeof catalogHistoryQuery>,signal?:AbortSignal) { // CAT-035 GET /v1/internal/priority-tiers/{priorityTierId}/versions
  const key=idSchema.parse(id); return parsed(catalogHistoryResponse(priorityTierSchema),await adminApi.request("GET",`priority-tiers/${key}/versions`,{params:catalogHistoryQuery.parse(query),signal}));
}
export async function getPriorityTierVersion(id:string,versionId:string,signal?:AbortSignal) { // CAT-036 GET /v1/internal/priority-tiers/{priorityTierId}/versions/{versionId}
  const key=idSchema.parse(id), version=idSchema.parse(versionId); const result=parsed(catalogDetailResponse(priorityTierSchema),await adminApi.request("GET",`priority-tiers/${key}/versions/${version}`,{signal})); if(result.data.resourceId!==key||result.data.id!==version) throw new AdminApiError("Backend trả về sai phiên bản.","invalid-response"); return result.data;
}
export async function createPriorityTierVersion(id:string,body:unknown,key:string) { // CAT-030 POST /v1/internal/priority-tiers/{priorityTierId}/versions
  const resource=idSchema.parse(id);const input=priorityTierVersionInput.parse(body);const result=parsed(catalogDetailResponse(priorityTierSchema),await adminApi.request("POST",`priority-tiers/${resource}/versions`,{data:input,headers:headers(key,input.expectedVersion)}));if(result.data.resourceId!==resource||result.data.version!==input.expectedVersion+1)throw new AdminApiError("Backend trả về phiên bản mức ưu tiên không khớp yêu cầu.","invalid-response");return result;
}
export async function priorityTierImpactPreview(id:string,body:unknown,key:string,signal?:AbortSignal) { // CAT-015 POST /v1/internal/priority-tiers/{priorityTierId}/impact-previews
  const resource=idSchema.parse(id); return parsed(impactPreviewResponse,await adminApi.request("POST",`priority-tiers/${resource}/impact-previews`,{data:impactPreviewInput.parse(body),headers:headers(key),signal})).data;
}
export async function priorityTierCommand(id:string,body:unknown,key:string,targetVersion:number) { // CAT-014 POST /v1/internal/priority-tiers/{priorityTierId}/commands
  const resource=idSchema.parse(id);const input=versionCommandInput.parse(body);const result=parsed(commandReceiptResponse,await adminApi.request("POST",`priority-tiers/${resource}/commands`,{data:input,headers:headers(key,input.expectedVersion)})).data;const expectedResultVersion=input.action==="RESTORE"?input.expectedVersion+1:z.number().int().positive().parse(targetVersion);if(result.resourceType!=="priority-tiers"||result.resourceId!==resource||result.resultVersion!==expectedResultVersion)throw new AdminApiError("Kết quả lệnh không khớp mức ưu tiên hoặc phiên bản.","invalid-response");return result;
}
