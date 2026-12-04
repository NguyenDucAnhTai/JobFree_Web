import { z } from "zod";

export const identityReviewItemSchema = z.object({
  submissionId: z.string().uuid(),
  profileId: z.string().uuid(),
  role: z.enum(["worker", "employer"]),
  accountFullNameMasked: z.string().refine((value) => value.trim().length > 0),
  idFullNameMasked: z.string().refine((value) => value.trim().length > 0),
  maskedIdNumber: z.string().refine((value) => {
    const digits = value.match(/\d/g) ?? [];
    const maskedPrefix = value.slice(0, -3);
    return digits.length === 3 && /\d{3}$/.test(value) && maskedPrefix.trim().length > 0 && !/\d/.test(maskedPrefix);
  }),
  dateOfBirthMasked: z.string().refine((value) => {
    const digitGroups = value.match(/\d+/g) ?? [];
    return digitGroups.length === 1 && digitGroups[0].length === 4;
  }),
  submittedAt: z.iso.datetime({ offset: true }),
  status: z.enum(["pending_review", "approved", "rejected"]),
  decidedAt: z.iso.datetime({ offset: true }).nullable(),
  decidedByStaffId: z.string().uuid().nullable(),
});
export const identityReviewListSchema = z.object({
  data: z.object({ items: z.array(identityReviewItemSchema), nextCursor: z.string().max(512).nullable() }),
  meta: z.object({ traceId: z.string(), generatedAt: z.iso.datetime({ offset: true }) }),
});
export const identityReviewParamsSchema = z.object({
  status: z.enum(["pending_review", "approved", "rejected"]).default("pending_review"),
  role: z.enum(["worker", "employer"]).optional(),
  cursor: z.string().max(512).optional(),
  limit: z.number().int().min(1).max(100).default(50),
});
export const identityReviewRevealReasonSchema = z.string()
  .trim()
  .min(5, "Lý do cần ít nhất 5 ký tự sau khi bỏ khoảng trắng.")
  .max(300, "Lý do không được dài quá 300 ký tự.");
export const identityReviewRevealRequestSchema = z.object({ reason: identityReviewRevealReasonSchema });
export const identityReviewRevealResponseSchema = z.object({
  data: z.object({
    submissionId: z.string().uuid(),
    fullName: z.string().refine((value) => value.trim().length > 0),
    idNumber: z.string().regex(/^\d{12}$/),
    dateOfBirth: z.iso.date(),
  }),
  meta: z.object({ traceId: z.string(), generatedAt: z.iso.datetime({ offset: true }) }),
});
export const identityReviewDecisionInputSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().nullable().optional(),
}).superRefine(({ decision, reason }, context) => {
  const normalizedReason = reason?.trim() || undefined;
  if (decision === "reject" && !normalizedReason) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Lý do từ chối là bắt buộc." });
    return;
  }
  if (normalizedReason !== undefined && (normalizedReason.length < 5 || normalizedReason.length > 300)) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Lý do cần từ 5 đến 300 ký tự sau khi bỏ khoảng trắng." });
  }
}).transform(({ decision, reason }) => ({ decision, ...(reason?.trim() ? { reason: reason.trim() } : {}) }));
export const identityReviewDecisionResponseSchema = z.object({
  data: z.object({ submissionId: z.string().uuid(), status: z.enum(["approved", "rejected"]) }),
  meta: z.object({ traceId: z.string(), generatedAt: z.iso.datetime({ offset: true }) }),
});

export type IdentityReviewItem = z.infer<typeof identityReviewItemSchema>;
export type IdentityReviewParams = z.input<typeof identityReviewParamsSchema>;
export type IdentityReviewPage = z.infer<typeof identityReviewListSchema>["data"];
export type IdentityReveal = z.infer<typeof identityReviewRevealResponseSchema>["data"];
export type IdentityReviewDecision = z.infer<typeof identityReviewDecisionInputSchema>["decision"];
export type IdentityReviewDecisionInput = z.input<typeof identityReviewDecisionInputSchema>;
export type IdentityReviewDecisionRequest = z.output<typeof identityReviewDecisionInputSchema>;
