import { z } from "zod";
import type { AdminApiClient } from "../../api/admin/adminApiClient.ts";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import { adminApi } from "../../api/admin/adminApi.config.ts";

const identityReviewItemSchema = z.object({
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

const identityReviewListSchema = z.object({
  data: z.object({
    items: z.array(identityReviewItemSchema),
    nextCursor: z.string().max(512).nullable(),
  }),
  meta: z.object({ traceId: z.string(), generatedAt: z.iso.datetime({ offset: true }) }),
});

const identityReviewParamsSchema = z.object({
  status: z.enum(["pending_review", "approved", "rejected"]).default("pending_review"),
  role: z.enum(["worker", "employer"]).optional(),
  cursor: z.string().max(512).optional(),
  limit: z.number().int().min(1).max(100).default(50),
});

export const identityReviewRevealReasonSchema = z.string()
  .trim()
  .min(5, "Lý do cần ít nhất 5 ký tự sau khi bỏ khoảng trắng.")
  .max(300, "Lý do không được dài quá 300 ký tự.");

const identityReviewRevealRequestSchema = z.object({ reason: identityReviewRevealReasonSchema });
const identityReviewRevealResponseSchema = z.object({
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
}).transform(({ decision, reason }) => ({
  decision,
  ...(reason?.trim() ? { reason: reason.trim() } : {}),
}));

const identityReviewDecisionResponseSchema = z.object({
  data: z.object({
    submissionId: z.string().uuid(),
    status: z.enum(["approved", "rejected"]),
  }),
  meta: z.object({ traceId: z.string(), generatedAt: z.iso.datetime({ offset: true }) }),
});

export type IdentityReviewItem = z.infer<typeof identityReviewItemSchema>;
export type IdentityReviewParams = z.input<typeof identityReviewParamsSchema>;
export type IdentityReviewPage = z.infer<typeof identityReviewListSchema>["data"];
export type IdentityReveal = z.infer<typeof identityReviewRevealResponseSchema>["data"];
export type IdentityReviewDecision = z.infer<typeof identityReviewDecisionInputSchema>["decision"];
export type IdentityReviewDecisionInput = z.input<typeof identityReviewDecisionInputSchema>;
export type IdentityReviewDecisionRequest = z.output<typeof identityReviewDecisionInputSchema>;

export function createIdentityReviewApi(client: AdminApiClient) {
  return {
    async list(params: IdentityReviewParams, signal?: AbortSignal): Promise<IdentityReviewPage> {
      const query = identityReviewParamsSchema.parse(params);
      const response: unknown = await client.request("GET", "identity-reviews", { params: query, signal });
      const parsed = identityReviewListSchema.safeParse(response);
      if (!parsed.success) {
        throw new AdminApiError("The server returned an invalid response.", "invalid-response");
      }
      return parsed.data.data;
    },
    async reveal(submissionId: string, reason: string, signal?: AbortSignal): Promise<IdentityReveal> {
      const id = z.string().uuid().safeParse(submissionId);
      const request = identityReviewRevealRequestSchema.safeParse({ reason });
      if (!id.success || !request.success) {
        throw new AdminApiError("The reveal request is invalid.", "validation");
      }

      const response: unknown = await client.request("POST", `identity-reviews/${id.data}/reveal`, {
        data: request.data,
        signal,
      });
      const parsed = identityReviewRevealResponseSchema.safeParse(response);
      if (!parsed.success || parsed.data.data.submissionId !== id.data) {
        throw new AdminApiError("The server returned an invalid response.", "invalid-response");
      }
      return parsed.data.data;
    },
    async decide(
      submissionId: string,
      request: IdentityReviewDecisionInput,
      idempotencyKey: string,
      signal?: AbortSignal,
    ): Promise<{ submissionId: string; status: "approved" | "rejected" }> {
      const id = z.string().uuid().safeParse(submissionId);
      const decision = identityReviewDecisionInputSchema.safeParse(request);
      const key = z.string().uuid().safeParse(idempotencyKey);
      if (!id.success || !decision.success || !key.success || key.data === "00000000-0000-0000-0000-000000000000") {
        throw new AdminApiError("The decision request is invalid.", "validation");
      }

      const response: unknown = await client.request("POST", `identity-reviews/${id.data}/decision`, {
        data: decision.data,
        headers: { "Idempotency-Key": key.data },
        signal,
      });
      const parsed = identityReviewDecisionResponseSchema.safeParse(response);
      const expectedStatus = decision.data.decision === "approve" ? "approved" : "rejected";
      if (!parsed.success || parsed.data.data.submissionId !== id.data || parsed.data.data.status !== expectedStatus) {
        throw new AdminApiError("The server response could not confirm the decision result.", "invalid-response");
      }
      return parsed.data.data;
    },
  };
}

export const identityReviewApi = createIdentityReviewApi(adminApi);
