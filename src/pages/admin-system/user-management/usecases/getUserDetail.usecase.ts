import { getUserDetailService } from "../services/user-management.service";

export const getUserDetailUseCase = (userId: string, signal?: AbortSignal) => getUserDetailService(userId, signal);
