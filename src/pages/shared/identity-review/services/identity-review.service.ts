import { decideIdentityReview, getIdentityReviews, revealIdentityReview } from "@/services/admin/identity-review.service";
import type { IdentityReviewDecisionInput, IdentityReviewParams } from "../models/identity-review.model";

export const listIdentityReviewsService = (params: IdentityReviewParams, signal?: AbortSignal) => getIdentityReviews(params, signal);
export const revealIdentityReviewService = (submissionId: string, reason: string, signal?: AbortSignal) =>
  revealIdentityReview(submissionId, reason, signal);
export const decideIdentityReviewService = (submissionId: string, request: IdentityReviewDecisionInput, key: string, signal?: AbortSignal) =>
  decideIdentityReview(submissionId, request, key, signal);
