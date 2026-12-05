import { z } from "zod";
import { MoneyDtoSchema } from "../adminApi.types";

const uuid = z.string().uuid();
const instant = z.iso.datetime({ offset: true });
const meta = z.object({ traceId: z.string(), generatedAt: instant }).strict();
const envelope = <T extends z.ZodType>(data: T) => z.object({ data, meta }).strict();
const page = z.object({ nextCursor: z.string().nullable(), hasMore: z.boolean(), pageSize: z.number().int().positive() }).strict();
const subService = z.object({ id: uuid, name: z.string(), isActive: z.boolean() }).strict();
export const cancellationCutoffBasis = "WORKER_RECEIVED_JOB_AND_TRAVEL_STARTED" as const;

export const serviceSchema = z.object({ id: uuid, version: z.number().int().positive(), createdAt: instant, updatedAt: instant, name: z.string(), description: z.string(), iconKey: z.string().nullable(), isActive: z.boolean(), activeVersionId: uuid.nullable(), subServices: z.array(subService), basePrice: MoneyDtoSchema.nullable() }).strict();
const versionState = z.enum(["DRAFT", "SCHEDULED", "ACTIVE", "INACTIVE", "SUPERSEDED", "ARCHIVED"]);
export const serviceVersionSchema = z.object({ id: uuid, version: z.number().int().positive(), createdAt: instant, updatedAt: instant, serviceId: uuid, state: versionState, name: z.string(), description: z.string(), effectiveFrom: instant, effectiveTo: instant.nullable(), subServices: z.array(subService), basePrice: MoneyDtoSchema.nullable(), resourceId: uuid }).strict();
export const priorityTierSchema = z.object({ id: uuid, version: z.number().int().positive(), createdAt: instant, updatedAt: instant, name: z.string(), description: z.string(), fee: MoneyDtoSchema, timeoutSeconds: z.number().int(), state: versionState, effectiveFrom: instant, effectiveTo: instant.nullable(), dispatchWindowMinSeconds: z.number().int(), dispatchWindowMaxSeconds: z.number().int(), resourceId: uuid, feeMode: z.string(), activeVersionId: uuid.nullable(), supersedesVersionId: uuid.nullable() }).strict();
const cancellationBand = z.object({ hoursBeforeStart: z.number().int(), penaltyBps: z.number().int() }).strict();
export const cancellationPolicySchema = z.object({ id: uuid, version: z.number().int().positive(), createdAt: instant, updatedAt: instant, name: z.string(), rules: z.array(cancellationBand), state: versionState, effectiveFrom: instant, effectiveTo: instant.nullable(), postingGraceSeconds: z.number().int(), freeBeforeStartSeconds: z.number().int(), lateFixedPenalty: MoneyDtoSchema, latePenaltyBps: z.number().int(), resourceId: uuid, freeCancellationCutoffBasis: z.string(), activeVersionId: uuid.nullable(), supersedesVersionId: uuid.nullable() }).strict();
export const catalogListResponse = <T extends z.ZodType>(item: T) => envelope(z.array(item));
export const catalogDetailResponse = <T extends z.ZodType>(item: T) => envelope(item);
export const catalogHistoryResponse = <T extends z.ZodType>(item: T) => z.object({ data: z.array(item), meta, page }).strict();
export const commandReceiptResponse = envelope(z.object({ id: uuid, resourceType: z.string(), resourceId: uuid, resultVersion: z.number().int().positive(), status: z.literal("APPLIED"), auditId: uuid, correlationId: uuid, pollUrl: z.string().nullable() }).strict());
export const impactPreviewResponse = envelope(z.object({ id: uuid, resourceId: uuid, versionId: uuid, resourceVersion: z.number().int().positive(), effectiveAt: instant, affectedFutureCount: z.number().int().nonnegative().nullable(), committedJobsRepriced: z.boolean(), warnings: z.array(z.string()), expiresAt: instant }).strict());
export const catalogHistoryQuery = z.object({ cursor: z.string().optional(), pageSize: z.number().int().positive().max(100).default(50), sort: z.string().optional(), search: z.string().optional(), from: instant.optional(), to: instant.optional() });
export const catalogCreateService = z.object({ name: z.string().trim().min(1).max(200), description: z.string().trim().max(2000), iconKey: z.string().trim().max(100).nullable().optional() }).strict();
export const serviceVersionInput = z.object({ expectedVersion: z.number().int().positive(), reason: z.string().trim().min(1).max(1000), name: z.string().trim().min(1).max(200), description: z.string().trim().max(2000), effectiveFrom: instant, effectiveTo: instant.nullable().optional(), subServices: z.array(z.object({ id: uuid.optional(), name: z.string().trim().min(1).max(200), isActive: z.boolean() }).strict()) }).strict();
export const priorityTierInput = z.object({ name: z.string().trim().min(1).max(200), description: z.string().trim().max(2000), fee: MoneyDtoSchema, timeoutSeconds: z.number().int().positive(), effectiveFrom: instant, effectiveTo: instant.nullable().optional(), dispatchWindowMinSeconds: z.number().int().positive(), dispatchWindowMaxSeconds: z.number().int().positive() }).strict();
export const priorityTierVersionInput = priorityTierInput.extend({ expectedVersion: z.number().int().positive(), reason: z.string().trim().min(1).max(1000) }).strict();
export const cancellationPolicyInput = z.object({ name: z.string().trim().min(1).max(200), effectiveFrom: instant, effectiveTo: instant.nullable().optional(), lateFixedPenalty: MoneyDtoSchema, latePenaltyBps: z.number().int().min(0).max(10000), freeCancellationCutoffBasis: z.literal(cancellationCutoffBasis) }).strict();
export const cancellationPolicyVersionInput = cancellationPolicyInput.extend({ expectedVersion: z.number().int().positive(), reason: z.string().trim().min(1).max(1000) }).strict();
export const versionCommandInput = z.object({ expectedVersion: z.number().int().positive(), reason: z.string().trim().min(1).max(1000), versionId: uuid, action: z.enum(["ACTIVATE", "DEACTIVATE", "ARCHIVE", "RESTORE"]), effectiveAt: instant.optional(), impactPreviewId: uuid.optional() }).strict();
export const impactPreviewInput = z.object({ versionId: uuid, effectiveAt: instant, reason: z.string().trim().min(1).max(1000) }).strict();

export type ServiceRecord = z.infer<typeof serviceSchema>;
export type ServiceVersionRecord = z.infer<typeof serviceVersionSchema>;
export type PriorityTierRecord = z.infer<typeof priorityTierSchema>;
export type CancellationPolicyRecord = z.infer<typeof cancellationPolicySchema>;
