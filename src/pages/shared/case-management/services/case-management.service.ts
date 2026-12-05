import type { CaseCreateRequest, CaseTransitionRequest, CasesQuery } from "@/api/admin/contracts/case-management.schema";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { createCase, getCaseDetail, getCaseEvents, getCases, transitionCase } from "@/services/admin/case.service";

export const caseManagementService = {
  async list(query: CasesQuery, signal?: AbortSignal) { const result = await getCases(query, signal); return { rows: result.data, page: result.page }; },
  async detail(caseId: string, signal?: AbortSignal) { return (await getCaseDetail(caseId, signal)).data; },
  async events(caseId: string, cursor?: string, signal?: AbortSignal) { const result = await getCaseEvents(caseId, cursor, signal); return { rows: result.data, page: result.page }; },
  async create(request: CaseCreateRequest, key: string) { return (await createCase(request, key)).data; },
  async transition(caseId: string, request: CaseTransitionRequest, key: string) {
    const receipt = (await transitionCase(caseId, request, key)).data;
    if (receipt.resourceType !== "cases" || receipt.resourceId !== caseId || (receipt.status === "APPLIED" && receipt.resultVersion !== request.expectedVersion + 1)) {
      throw new AdminApiError("Backend trả về xác nhận thao tác không khớp hồ sơ.", "invalid-response");
    }
    return receipt;
  },
};
