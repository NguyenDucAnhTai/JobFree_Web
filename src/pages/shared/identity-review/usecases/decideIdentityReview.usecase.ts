import { decideIdentityReviewService } from "../services/identity-review.service";
import type { IdentityReviewDecisionInput } from "../models/identity-review.model";

export const decideIdentityReviewUseCase = (submissionId: string, request: IdentityReviewDecisionInput, key: string, signal?: AbortSignal) =>
  decideIdentityReviewService(submissionId, request, key, signal);
