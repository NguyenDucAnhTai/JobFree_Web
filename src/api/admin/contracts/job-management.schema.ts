import { z } from "zod";
import { MoneyDtoSchema } from "../adminApi.types.ts";

const uuid = z.string().uuid();
const instant = z.iso.datetime({ offset: true });
const meta = z.object({ traceId: z.string(), generatedAt: instant }).strict();
const page = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  totalCount: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
}).strict();
const cursorPage = z.object({ nextCursor: z.string().nullable(), hasMore: z.boolean(), pageSize: z.number().int().positive() }).strict();
const lookup = z.object({ id: uuid, code: z.string(), label: z.string(), isActive: z.boolean(), parentId: uuid.nullable() }).strict();
const identity = z.object({
  id: uuid,
  displayName: z.string(),
  phoneMasked: z.string().nullable(),
  emailMasked: z.string().nullable(),
  role: z.enum(["WORKER", "EMPLOYER"]),
}).strict();

export const jobStateSchema = z.enum([
  "DRAFT", "PAYMENT_PENDING", "OPEN", "MATCHING", "ASSIGNED", "IN_PROGRESS",
  "COMPLETION_SUBMITTED", "COMPLETED_CONFIRMED", "CANCELLED", "DISPUTED",
]);
export const jobTabSchema = z.enum(["ALL", "WAITING", "MATCHED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "DISPUTED"]);
export const jobTransitionActionSchema = z.enum(["CANCEL", "CONFIRM_COMPLETION", "OPEN_DISPUTE"]);
export const jobAllowedActionSchema = z.enum(["CANCEL", "CONFIRM_COMPLETION", "OPEN_DISPUTE", "ASSIGN"]);
export const jobSortSchema = z.enum([
  "id", "-id", "createdAt,id", "-createdAt,id", "startsAt,id", "-startsAt,id",
  "code,id", "-code,id", "updatedAt,id", "-updatedAt,id",
]);
export const jobItemSchema = z.object({
  id: uuid,
  version: z.number().int().positive(),
  createdAt: instant,
  updatedAt: instant,
  code: z.string(),
  title: z.string(),
  service: lookup,
  region: lookup,
  employer: identity,
  workers: z.array(identity),
  priorityTier: lookup,
  jobState: jobStateSchema,
  paymentState: z.enum(["CREATED", "PENDING", "PAID_CONFIRMED", "EXPIRED", "FAILED"]),
  fundsState: z.enum(["NOT_FUNDED", "FUNDS_LOCKED", "RELEASE_ELIGIBLE", "ON_HOLD", "RELEASED", "REFUND_PENDING", "REFUNDED"]),
  startsAt: instant,
  endsAt: instant,
  requiredWorkers: z.number().int().nonnegative(),
  assignedWorkers: z.number().int().nonnegative(),
  employerTotal: MoneyDtoSchema.nullable(),
  addressSummary: z.string(),
  riskFlags: z.array(z.string()),
  subService: lookup.nullable(),
  slaDueAt: instant.nullable(),
  slaState: z.enum(["ON_TIME", "AT_RISK", "OVERDUE", "UNKNOWN"]),
  workerAvailabilityState: z.enum(["AVAILABLE", "BUSY", "OFFLINE", "UNKNOWN"]),
  workerObservedAt: instant.nullable(),
  lastEventAt: instant.nullable(),
  matchingState: z.enum(["NOT_STARTED", "SEARCHING", "OFFERED", "MATCHED", "EXHAUSTED"]),
}).strict();

const attendance = z.object({
  id: uuid,
  workerId: uuid,
  checkInAt: instant.nullable(),
  checkOutAt: instant.nullable(),
  method: z.enum(["QR", "ADMIN_REVIEW"]),
  evidenceIds: z.array(uuid),
  reviewState: z.enum(["PENDING", "VALID", "REJECTED"]),
}).strict();
const financialSnapshot = z.object({
  id: uuid,
  jobId: uuid,
  committedAt: instant,
  pricingVersionId: uuid,
  serviceVersionId: uuid,
  workerWage: MoneyDtoSchema,
  platformFee: MoneyDtoSchema,
  priorityFee: MoneyDtoSchema,
  voucherDiscount: MoneyDtoSchema,
  jobfreeFunded: MoneyDtoSchema,
  employerFunded: MoneyDtoSchema,
  providerFunded: MoneyDtoSchema,
  employerTotal: MoneyDtoSchema,
  recognizedRevenue: MoneyDtoSchema.nullable(),
}).strict();

export const jobDetailSchema = jobItemSchema.extend({
  notes: z.string().nullable(),
  location: z.object({ address: z.string(), latitude: z.number().nullable(), longitude: z.number().nullable() }).strict(),
  attendance: z.array(attendance),
  financialSnapshot: financialSnapshot.nullable(),
  completionConfirmationMethod: z.enum(["EMPLOYER_ACCEPTED", "AUTO_CONFIRMED", "ADMIN_RESOLVED"]).nullable(),
  verificationSummary: z.object({ allAssignedVerified: z.boolean() }).strict(),
  allowedActions: z.array(jobAllowedActionSchema),
}).strict();

export const jobEventSchema = z.object({
  id: uuid,
  eventType: z.string(),
  occurredAt: instant,
  receivedAt: instant,
  actor: identity.nullable(),
  description: z.string(),
  evidenceIds: z.array(uuid),
  correlationId: uuid,
}).strict();
export const jobCandidateSchema = z.object({
  worker: identity,
  verificationState: z.string(),
  availabilityState: z.string(),
  distanceMeters: z.number().int().nonnegative().nullable(),
  rating: z.number().nullable(),
  completionRate: z.number().nullable(),
  score: z.number().nullable(),
  eligible: z.boolean(),
  ineligibilityReasons: z.array(z.string()),
  availabilityVersion: z.number().int().positive(),
  ruleVersion: z.string().min(1).max(80),
  noShowRate: z.number().nullable(),
  locationObservedAt: instant.nullable(),
}).strict();
export const jobAssignmentSchema = z.object({
  id: uuid,
  version: z.number().int().positive(),
  createdAt: instant,
  updatedAt: instant,
  jobId: uuid,
  workerId: uuid,
  state: z.enum(["OFFERED", "ACCEPTED", "DECLINED", "EXPIRED", "CANCELLED", "ASSIGNED"]),
  expiresAt: instant.nullable(),
  source: z.enum(["ADMIN", "ALGORITHM"]),
}).strict();
export const jobStateTabsSchema = z.object({
  tabs: z.array(z.object({ key: jobTabSchema, jobStates: z.array(jobStateSchema), count: z.number().int().nonnegative().nullable() }).strict()),
}).strict();
const filterOptionsSchema = z.object({ items: z.array(lookup) }).strict();
const commandReceiptSchema = z.object({
  id: uuid,
  resourceType: z.string(),
  resourceId: uuid,
  resultVersion: z.number().int().positive(),
  status: z.literal("APPLIED"),
  auditId: uuid,
  correlationId: uuid,
  pollUrl: z.string().nullable(),
}).strict();

export const jobsResponseSchema = z.object({ data: z.array(jobItemSchema), page, meta }).strict();
export const jobDetailResponseSchema = z.object({ data: jobDetailSchema, meta }).strict();
export const jobEventsResponseSchema = z.object({ data: z.array(jobEventSchema), page: cursorPage, meta }).strict();
export const jobCandidatesResponseSchema = z.object({ data: z.array(jobCandidateSchema), meta }).strict();
export const jobAssignmentsResponseSchema = z.object({ data: z.array(jobAssignmentSchema), meta }).strict();
export const jobAssignmentResponseSchema = z.object({ data: jobAssignmentSchema, meta }).strict();
export const jobStateTabsResponseSchema = z.object({ data: jobStateTabsSchema, meta }).strict();
export const jobFilterOptionsResponseSchema = z.object({ data: filterOptionsSchema, meta }).strict();
export const jobTransitionResponseSchema = z.object({ data: commandReceiptSchema, meta }).strict();

export const jobsQuerySchema = z.object({
  page: z.number().int().min(1).max(100000),
  pageSize: z.number().int().min(1).max(100),
  sort: jobSortSchema,
  search: z.string().trim().max(100).optional(),
  jobState: jobStateSchema.optional(),
  serviceId: uuid.optional(),
  regionId: uuid.optional(),
  priorityTierId: uuid.optional(),
  employerId: uuid.optional(),
  workerId: uuid.optional(),
  riskOnly: z.boolean().optional(),
  from: instant.optional(),
  to: instant.optional(),
  stateTab: jobTabSchema.optional(),
}).strict().superRefine(({ from, to }, context) => {
  if (from && to && Date.parse(to) <= Date.parse(from)) {
    context.addIssue({ code: "custom", path: ["to"], message: "Thời điểm kết thúc phải sau thời điểm bắt đầu." });
  }
});
export const jobEventsQuerySchema = z.object({
  cursor: z.string().max(512).optional(),
  pageSize: z.number().int().min(1).max(100),
  sort: z.enum(["id", "-id", "occurredAt,id", "-occurredAt,id"]),
  search: z.string().trim().max(100).optional(),
  from: instant.optional(),
  to: instant.optional(),
}).strict();
export const jobCandidatesQuerySchema = z.object({
  sort: z.enum(["-score,id", "distanceMeters,id"]),
  search: z.string().trim().max(100).optional(),
  availableOnly: z.boolean().optional(),
  radiusMeters: z.number().int().min(100).max(50000).optional(),
  from: instant.optional(),
  to: instant.optional(),
  limit: z.number().int().min(1).max(100),
}).strict();
export const jobAssignmentsQuerySchema = z.object({ sort: z.enum(["-createdAt,id", "createdAt,id"]) }).strict();
export const jobStateTabsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  serviceId: uuid.optional(),
  regionId: uuid.optional(),
  from: instant.optional(),
  to: instant.optional(),
}).strict();

export const jobTransitionRequestSchema = z.object({
  expectedVersion: z.number().int().min(1),
  reason: z.string().min(10).max(1000),
  action: jobTransitionActionSchema,
  evidenceIds: z.array(uuid).max(20),
}).strict();
export const jobAssignmentOfferRequestSchema = z.object({
  expectedVersion: z.number().int().min(1),
  reason: z.string().min(10).max(1000),
  workerId: uuid,
  availabilityVersion: z.number().int().min(1),
  matchingRuleVersion: z.string().trim().min(1).max(80),
}).strict();
export const jobAssignmentWithdrawRequestSchema = z.object({
  expectedVersion: z.number().int().min(1),
  reason: z.string().min(10).max(1000),
}).strict();

export type JobItem = z.infer<typeof jobItemSchema>;
export type JobDetail = z.infer<typeof jobDetailSchema>;
export type JobEvent = z.infer<typeof jobEventSchema>;
export type JobCandidate = z.infer<typeof jobCandidateSchema>;
export type JobAssignment = z.infer<typeof jobAssignmentSchema>;
export type JobTab = z.infer<typeof jobTabSchema>;
export type JobState = z.infer<typeof jobStateSchema>;
export type JobTransitionAction = z.infer<typeof jobTransitionActionSchema>;
export type JobAllowedAction = z.infer<typeof jobAllowedActionSchema>;
export type JobsQuery = z.infer<typeof jobsQuerySchema>;
export type JobEventsQuery = z.infer<typeof jobEventsQuerySchema>;
export type JobCandidatesQuery = z.infer<typeof jobCandidatesQuerySchema>;
export type JobAssignmentsQuery = z.infer<typeof jobAssignmentsQuerySchema>;
export type JobStateTabsQuery = z.infer<typeof jobStateTabsQuerySchema>;
export type JobTransitionRequest = z.infer<typeof jobTransitionRequestSchema>;
export type JobAssignmentOfferRequest = z.infer<typeof jobAssignmentOfferRequestSchema>;
export type JobAssignmentWithdrawRequest = z.infer<typeof jobAssignmentWithdrawRequestSchema>;
export type NumberPage = z.infer<typeof page>;
export type CursorPage = z.infer<typeof cursorPage>;
