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
import { jobManagementService } from "../services/job-management.service";

export const listJobsUseCase = (query: JobsQuery, signal?: AbortSignal) => jobManagementService.list(query, signal);
export const getJobDetailUseCase = (jobId: string, signal?: AbortSignal) => jobManagementService.detail(jobId, signal);
export const getJobEventsUseCase = (jobId: string, query: JobEventsQuery, signal?: AbortSignal) => jobManagementService.events(jobId, query, signal);
export const transitionJobUseCase = (jobId: string, request: JobTransitionRequest, key: string, signal?: AbortSignal) => jobManagementService.transition(jobId, request, key, signal);
export const getJobCandidatesUseCase = (jobId: string, query: JobCandidatesQuery, signal?: AbortSignal) => jobManagementService.candidates(jobId, query, signal);
export const offerJobAssignmentUseCase = (jobId: string, request: JobAssignmentOfferRequest, key: string, signal?: AbortSignal) => jobManagementService.offer(jobId, request, key, signal);
export const getJobAssignmentUseCase = (jobId: string, assignmentId: string, signal?: AbortSignal) => jobManagementService.assignment(jobId, assignmentId, signal);
export const getJobAssignmentsUseCase = (jobId: string, query: JobAssignmentsQuery, signal?: AbortSignal) => jobManagementService.assignments(jobId, query, signal);
export const withdrawJobAssignmentUseCase = (jobId: string, assignmentId: string, request: JobAssignmentWithdrawRequest, key: string, signal?: AbortSignal) => jobManagementService.withdraw(jobId, assignmentId, request, key, signal);
export const getJobStateTabsUseCase = (query: JobStateTabsQuery, signal?: AbortSignal) => jobManagementService.tabs(query, signal);
export const getJobServiceOptionsUseCase = (signal?: AbortSignal) => jobManagementService.serviceOptions(signal);
export const getJobRegionOptionsUseCase = (signal?: AbortSignal) => jobManagementService.regionOptions(signal);
