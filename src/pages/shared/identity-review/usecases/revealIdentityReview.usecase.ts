import { revealIdentityReviewService } from "../services/identity-review.service";

export const revealIdentityReviewUseCase = (submissionId: string, reason: string, signal?: AbortSignal) =>
  revealIdentityReviewService(submissionId, reason, signal);
