import { transitionUserStatusService } from "../services/user-management.service";
import type { UserTransition } from "@/services/admin/user.service";

export const transitionUserUseCase = (userId: string, transition: UserTransition, key: string, signal?: AbortSignal) =>
  transitionUserStatusService(userId, transition, key, signal);
