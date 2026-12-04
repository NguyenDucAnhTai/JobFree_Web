import { z } from "zod";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import type { AdminApiClient } from "../../api/admin/adminApiClient.ts";
import { adminApi } from "../../api/admin/adminApi.config.ts";
import {
  identityReviewDecisionInputSchema,
  identityReviewDecisionResponseSchema,
  identityReviewListSchema,
  identityReviewParamsSchema,
  identityReviewRevealRequestSchema,
  identityReviewRevealResponseSchema,
} from "../../api/admin/contracts/identity-review.schema.ts";
import type {
  IdentityReviewDecisionInput,
  IdentityReviewPage,
  IdentityReviewParams,
  IdentityReveal,
} from "../../api/admin/contracts/identity-review.schema.ts";

export { identityReviewDecisionInputSchema, identityReviewRevealReasonSchema } from "../../api/admin/contracts/identity-review.schema.ts";
export type {
  IdentityReviewDecision,
  IdentityReviewDecisionInput,
  IdentityReviewDecisionRequest,
  IdentityReviewItem,
  IdentityReviewPage,
  IdentityReviewParams,
  IdentityReveal,
} from "../../api/admin/contracts/identity-review.schema.ts";

export function createIdentityReviewService(client: AdminApiClient) {
  return {
    // IDR-001 — List masked identity review submissions.
    async getIdentityReviews(params: IdentityReviewParams, signal?: AbortSignal): Promise<IdentityReviewPage> {
      const query = identityReviewParamsSchema.parse(params);
      const response: unknown = await client.request("GET", "identity-reviews", { params: query, signal });
      const parsed = identityReviewListSchema.safeParse(response);
      if (!parsed.success) throw new AdminApiError("The server returned an invalid response.", "invalid-response");
      return parsed.data.data;
    },

    // IDR-002 — Reveal one identity submission after an explicit purpose is provided.
    async revealIdentityReview(submissionId: string, reason: string, signal?: AbortSignal): Promise<IdentityReveal> {
      const id = z.string().uuid().safeParse(submissionId);
      const request = identityReviewRevealRequestSchema.safeParse({ reason });
      if (!id.success || !request.success) throw new AdminApiError("The reveal request is invalid.", "validation");
      const response: unknown = await client.request("POST", `identity-reviews/${id.data}/reveal`, { data: request.data, signal });
      const parsed = identityReviewRevealResponseSchema.safeParse(response);
      if (!parsed.success || parsed.data.data.submissionId !== id.data) {
        throw new AdminApiError("The server returned an invalid response.", "invalid-response");
      }
      return parsed.data.data;
    },

    // IDR-003 — Decide a submission using the confirmed decision and idempotency key.
    async decideIdentityReview(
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

const identityReviewService = createIdentityReviewService(adminApi);
export const getIdentityReviews = identityReviewService.getIdentityReviews;
export const revealIdentityReview = identityReviewService.revealIdentityReview;
export const decideIdentityReview = identityReviewService.decideIdentityReview;
