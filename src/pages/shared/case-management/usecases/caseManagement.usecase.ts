import { AdminApiError } from "@/api/admin/adminApiClient";
import type { CaseCreateRequest, CaseTransitionRequest, CasesQuery } from "@/api/admin/contracts/case-management.schema";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { actorScope } from "../models/case-management.model";
import type { CaseActor } from "../models/case-management.model";
import { caseManagementService } from "../services/case-management.service";

function assertCurrentAccess(scope: string) {
  const auth = useAuthStore.getState();
  if (!isCurrentAuthorization(auth.status, auth.user) || !auth.user) throw new AdminApiError("Phiên quản trị không còn hợp lệ.", "authentication");
  if (!auth.hasCapability("support.case.manage") || actorScope({ actorId: auth.user.id, authSubject: auth.user.authSubject, sessionId: auth.user.sessionId }) !== scope) throw new AdminApiError("Tài khoản không còn quyền xử lý hồ sơ.", "forbidden");
}

export const listCasesUseCase = (scope: string, query: CasesQuery, signal?: AbortSignal) => { assertCurrentAccess(scope); return caseManagementService.list(query, signal); };
export const getCaseDetailUseCase = (scope: string, caseId: string, signal?: AbortSignal) => { assertCurrentAccess(scope); return caseManagementService.detail(caseId, signal); };
export const getCaseEventsUseCase = (scope: string, caseId: string, cursor?: string, signal?: AbortSignal) => { assertCurrentAccess(scope); return caseManagementService.events(caseId, cursor, signal); };
export const createCaseUseCase = (scope: string, request: CaseCreateRequest, key: string) => { assertCurrentAccess(scope); return caseManagementService.create(request, key); };
export const transitionCaseUseCase = (scope: string, caseId: string, request: CaseTransitionRequest, key: string) => { assertCurrentAccess(scope); return caseManagementService.transition(caseId, request, key); };
export function currentCaseActor(): CaseActor | null {
  const auth = useAuthStore.getState(); if (!isCurrentAuthorization(auth.status, auth.user) || !auth.user || !auth.hasCapability("support.case.manage")) return null;
  return { actorId: auth.user.id, authSubject: auth.user.authSubject, sessionId: auth.user.sessionId };
}
