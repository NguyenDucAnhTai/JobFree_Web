import { listIdentityReviewsService } from "../services/identity-review.service";
import type { IdentityReviewParams } from "../models/identity-review.model";

export const getIdentityReviewsUseCase = (params: IdentityReviewParams, signal?: AbortSignal) => listIdentityReviewsService(params, signal);
