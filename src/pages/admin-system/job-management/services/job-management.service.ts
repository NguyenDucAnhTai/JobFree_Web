import {
  getJobAssignment,
  getJobAssignments,
  getJobCandidates,
  getJobDetail,
  getJobEvents,
  getJobRegionOptions,
  getJobs,
  getJobServiceOptions,
  getJobStateTabs,
  offerJobAssignment,
  transitionJob,
  withdrawJobAssignment,
} from "@/services/admin/job.service";

export const jobManagementService = {
  list: getJobs,
  detail: getJobDetail,
  events: getJobEvents,
  transition: transitionJob,
  candidates: getJobCandidates,
  offer: offerJobAssignment,
  assignment: getJobAssignment,
  assignments: getJobAssignments,
  withdraw: withdrawJobAssignment,
  tabs: getJobStateTabs,
  serviceOptions: getJobServiceOptions,
  regionOptions: getJobRegionOptions,
};
