import { z } from "zod";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import type { AdminApiClient } from "../../api/admin/adminApiClient.ts";
import { adminApi } from "../../api/admin/adminApi.config.ts";
import {
  userDetailResponseSchema,
  userListResponseSchema,
  userManagementQuerySchema,
  userTransitionResponseSchema,
  userTransitionSchema,
} from "../../api/admin/contracts/user-management.schema.ts";
import type { UserDetail, UserManagementQuery, UserTransition } from "../../api/admin/contracts/user-management.schema.ts";

export type UserList = z.infer<typeof userListResponseSchema>;
export type { UserDetail, UserItem, UserManagementQuery, UserTransition } from "../../api/admin/contracts/user-management.schema.ts";

export function createUserService(client: AdminApiClient) {
  return {
    // USR-001 — List users with server-side filters and pagination.
    async getUsers(query: UserManagementQuery, signal?: AbortSignal): Promise<UserList> {
      const params = userManagementQuerySchema.parse(query);
      const response: unknown = await client.request("GET", "users", { params, signal });
      const parsed = userListResponseSchema.safeParse(response);
      if (!parsed.success) throw new AdminApiError("The server returned an invalid response.", "invalid-response");
      return parsed.data;
    },

    // USR-002 — Get one user detail using the masked contract.
    async getUserDetail(userId: string, signal?: AbortSignal): Promise<UserDetail> {
      const id = z.string().uuid().safeParse(userId);
      if (!id.success) throw new AdminApiError("The user request is invalid.", "validation");
      const response: unknown = await client.request("GET", `users/${id.data}`, { signal });
      const parsed = userDetailResponseSchema.safeParse(response);
      if (!parsed.success || parsed.data.data.id !== id.data) {
        throw new AdminApiError("The server returned an invalid response.", "invalid-response");
      }
      return parsed.data.data;
    },

    // USR-003 — Submit a status transition with the required idempotency key.
    async transitionUserStatus(userId: string, transition: UserTransition, idempotencyKey: string, signal?: AbortSignal) {
      const id = z.string().uuid().safeParse(userId);
      const body = userTransitionSchema.safeParse(transition);
      const key = z.string().uuid().safeParse(idempotencyKey);
      if (!id.success || !body.success || !key.success || key.data === "00000000-0000-0000-0000-000000000000") {
        throw new AdminApiError("The status-change request is invalid.", "validation");
      }
      const response: unknown = await client.request("POST", `users/${id.data}/transitions`, {
        data: body.data,
        headers: { "Idempotency-Key": key.data },
        signal,
      });
      const parsed = userTransitionResponseSchema.safeParse(response);
      if (!parsed.success || parsed.data.data.resourceId !== id.data) {
        throw new AdminApiError("The server could not confirm the status-change result.", "invalid-response");
      }
      return parsed.data.data;
    },
  };
}

const userService = createUserService(adminApi);
export const getUsers = userService.getUsers;
export const getUserDetail = userService.getUserDetail;
export const transitionUserStatus = userService.transitionUserStatus;
