import { listUsersService } from "../services/user-management.service";
import type { UserManagementQuery } from "@/services/admin/user.service";

export const getUsersUseCase = (query: UserManagementQuery, signal?: AbortSignal) => listUsersService(query, signal);
