import { z } from "zod";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import { adminApi } from "../../api/admin/adminApi.config.ts";
import { cancellationPolicyInput, cancellationPolicySchema, cancellationPolicyVersionInput, catalogDetailResponse, catalogHistoryQuery, catalogHistoryResponse, catalogListResponse, commandReceiptResponse, impactPreviewInput, impactPreviewResponse, versionCommandInput } from "../../api/admin/contracts/catalog.schema.ts";
const idSchema=z.string().uuid(); const keySchema=idSchema.refine((value)=>value!=="00000000-0000-0000-0000-000000000000");
function parsed<T extends z.ZodType>(schema:T,value:unknown){const result=schema.safeParse(value);if(!result.success)throw new AdminApiError("Backend trả về dữ liệu không đúng hợp đồng.","invalid-response");return result.data;}
function headers(key:string,version?:number){return {"Idempotency-Key":keySchema.parse(key),...(version?{"If-Match":`"v${z.number().int().positive().parse(version)}"`}:{})};}
export async function listCancellationPolicies(params:{sort?:string;search?:string;state?:string;from?:string;to?:string},signal?:AbortSignal){ // CAT-016 GET /v1/internal/cancellation-policies
  return parsed(catalogListResponse(cancellationPolicySchema),await adminApi.request("GET","cancellation-policies",{params,signal}));
}
export async function getCancellationPolicy(id:string,signal?:AbortSignal){ // CAT-017 GET /v1/internal/cancellation-policies/{cancellationPolicyId}
  const key=idSchema.parse(id);const result=parsed(catalogDetailResponse(cancellationPolicySchema),await adminApi.request("GET",`cancellation-policies/${key}`,{signal}));if(result.data.resourceId!==key)throw new AdminApiError("Backend trả về sai chính sách.","invalid-response");return result.data;
}
export async function createCancellationPolicy(body:unknown,key:string){ // CAT-018 POST /v1/internal/cancellation-policies
  const input=cancellationPolicyInput.parse(body);const result=parsed(catalogDetailResponse(cancellationPolicySchema),await adminApi.request("POST","cancellation-policies",{data:input,headers:headers(key)}));if(result.data.version!==1||result.data.name!==input.name||result.data.lateFixedPenalty.amount!==input.lateFixedPenalty.amount||result.data.latePenaltyBps!==input.latePenaltyBps||result.data.freeCancellationCutoffBasis!==input.freeCancellationCutoffBasis)throw new AdminApiError("Kết quả tạo chính sách hủy không khớp yêu cầu.","invalid-response");return result;
}
export async function cancellationPolicyVersions(id:string,query:z.input<typeof catalogHistoryQuery>,signal?:AbortSignal){ // CAT-037 GET /v1/internal/cancellation-policies/{cancellationPolicyId}/versions
  const resource=idSchema.parse(id);return parsed(catalogHistoryResponse(cancellationPolicySchema),await adminApi.request("GET",`cancellation-policies/${resource}/versions`,{params:catalogHistoryQuery.parse(query),signal}));
}
export async function getCancellationPolicyVersion(id:string,versionId:string,signal?:AbortSignal){ // CAT-038 GET /v1/internal/cancellation-policies/{cancellationPolicyId}/versions/{versionId}
  const resource=idSchema.parse(id),version=idSchema.parse(versionId);const result=parsed(catalogDetailResponse(cancellationPolicySchema),await adminApi.request("GET",`cancellation-policies/${resource}/versions/${version}`,{signal}));if(result.data.resourceId!==resource||result.data.id!==version)throw new AdminApiError("Backend trả về sai phiên bản.","invalid-response");return result.data;
}
export async function createCancellationPolicyVersion(id:string,body:unknown,key:string){ // CAT-031 POST /v1/internal/cancellation-policies/{cancellationPolicyId}/versions
  const resource=idSchema.parse(id);const input=cancellationPolicyVersionInput.parse(body);const result=parsed(catalogDetailResponse(cancellationPolicySchema),await adminApi.request("POST",`cancellation-policies/${resource}/versions`,{data:input,headers:headers(key,input.expectedVersion)}));if(result.data.resourceId!==resource||result.data.version!==input.expectedVersion+1)throw new AdminApiError("Backend trả về phiên bản chính sách không khớp yêu cầu.","invalid-response");return result;
}
export async function cancellationPolicyImpactPreview(id:string,body:unknown,key:string,signal?:AbortSignal){ // CAT-020 POST /v1/internal/cancellation-policies/{cancellationPolicyId}/impact-previews
  const resource=idSchema.parse(id);return parsed(impactPreviewResponse,await adminApi.request("POST",`cancellation-policies/${resource}/impact-previews`,{data:impactPreviewInput.parse(body),headers:headers(key),signal})).data;
}
export async function cancellationPolicyCommand(id:string,body:unknown,key:string,targetVersion:number){ // CAT-019 POST /v1/internal/cancellation-policies/{cancellationPolicyId}/commands
  const resource=idSchema.parse(id);const input=versionCommandInput.parse(body);const result=parsed(commandReceiptResponse,await adminApi.request("POST",`cancellation-policies/${resource}/commands`,{data:input,headers:headers(key,input.expectedVersion)})).data;const expectedResultVersion=input.action==="RESTORE"?input.expectedVersion+1:z.number().int().positive().parse(targetVersion);if(result.resourceType!=="cancellation-policies"||result.resourceId!==resource||result.resultVersion!==expectedResultVersion)throw new AdminApiError("Kết quả lệnh không khớp chính sách hoặc phiên bản.","invalid-response");return result;
}
