import { z } from "zod";
import { MoneyDtoSchema } from "../adminApi.types.ts";

const instantSchema = z.iso.datetime({ offset: true });
const identitySchema = z.object({
  id: z.string().uuid(),
  displayName: z.string(),
  phoneMasked: z.string().nullable(),
  emailMasked: z.string().nullable(),
  role: z.enum(["WORKER", "EMPLOYER"]),
}).strict();
const userItemSchema = z.object({
  id: z.string().uuid(),
  version: z.number().int().positive(),
  createdAt: instantSchema,
  updatedAt: instantSchema,
  identity: identitySchema,
  state: z.enum(["ACTIVE", "SUSPENDED", "BLOCKED"]),
  verificationState: z.enum(["PENDING", "IN_REVIEW", "NEEDS_INFORMATION", "VERIFIED", "REJECTED"]),
  registeredAt: instantSchema,
  jobCount: z.number().int().nonnegative(),
  rating: z.number().min(0).max(5).nullable(),
  receivableTotal: MoneyDtoSchema,
  ledgerBalance: MoneyDtoSchema.nullable(),
  riskFlags: z.array(z.string()),
}).strict();
const pageSchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  totalCount: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
}).strict();
const metaSchema = z.object({
  traceId: z.string(),
  generatedAt: instantSchema,
}).strict();

export const userListResponseSchema = z.object({
  data: z.array(userItemSchema),
  page: pageSchema,
  meta: metaSchema,
}).strict();
export const userDetailResponseSchema = z.object({
  data: userItemSchema.extend({
    region: z.object({
      id: z.string().uuid(),
      code: z.string(),
      label: z.string(),
      isActive: z.boolean(),
      parentId: z.string().uuid().nullable(),
    }).strict(),
    serviceIds: z.array(z.string().uuid()),
    completionRate: z.number().min(0).max(1).nullable(),
    noShowCount: z.number().int().nonnegative(),
    disputeCount: z.number().int().nonnegative(),
    recentJobIds: z.array(z.string().uuid()),
    activeCases: z.array(z.string().uuid()),
    reviewSummary: z.string(),
  }).strict(),
  meta: metaSchema,
}).strict();

export const userManagementQuerySchema = z.object({
  page: z.number().int().min(1).max(100000).default(1),
  pageSize: z.number().int().min(1).max(100).default(50),
  sort: z.enum(["id", "-id", "createdAt,id", "-createdAt,id", "updatedAt,id", "-updatedAt,id"]).default("-createdAt,id"),
  search: z.string().trim().min(1).max(100).optional(),
  role: z.enum(["WORKER", "EMPLOYER"]).optional(),
  state: z.enum(["ACTIVE", "SUSPENDED", "BLOCKED"]).optional(),
  verificationState: z.enum(["PENDING", "IN_REVIEW", "NEEDS_INFORMATION", "VERIFIED", "REJECTED"]).optional(),
});
export const userTransitionActionSchema = z.enum(["SUSPEND", "BLOCK", "REACTIVATE"]);
export const userTransitionSchema = z.object({
  expectedVersion: z.number().int().min(1),
  reason: z.string().min(10).max(1000),
  action: userTransitionActionSchema,
  caseId: z.string().uuid(),
  expiresAt: instantSchema.optional(),
}).strict().superRefine((value, context) => {
  if (value.expiresAt && value.action !== "SUSPEND") {
    context.addIssue({ code: "custom", path: ["expiresAt"], message: "Thời hạn chỉ áp dụng khi tạm khóa." });
  }
});
export const userTransitionResponseSchema = z.object({
  data: z.object({
    id: z.string().uuid(),
    resourceType: z.literal("users"),
    resourceId: z.string().uuid(),
    resultVersion: z.number().int().positive(),
    status: z.literal("APPLIED"),
    auditId: z.string().uuid(),
    correlationId: z.string().uuid(),
    pollUrl: z.string().nullable(),
  }).strict(),
  meta: metaSchema,
}).strict();

export type UserManagementQuery = z.input<typeof userManagementQuerySchema>;
export type UserItem = z.infer<typeof userItemSchema>;
export type UserDetail = z.infer<typeof userDetailResponseSchema>["data"];
export type UserTransition = z.infer<typeof userTransitionSchema>;
