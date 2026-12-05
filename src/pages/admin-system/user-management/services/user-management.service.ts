import { getUserDetail, getUsers, transitionUserStatus } from "@/services/admin/user.service";
import type { UserManagementQuery, UserTransition } from "@/services/admin/user.service";

export const listUsersService = (query: UserManagementQuery, signal?: AbortSignal) => getUsers(query, signal);
export const getUserDetailService = (userId: string, signal?: AbortSignal) => getUserDetail(userId, signal);
export const transitionUserStatusService = (userId: string, transition: UserTransition, key: string, signal?: AbortSignal) =>
  transitionUserStatus(userId, transition, key, signal);
