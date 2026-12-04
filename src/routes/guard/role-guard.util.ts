import type { AuthStatus } from "../../stores/auth.store.ts";
import type { InternalRole } from "../../models/internal-role.model.ts";

export type RoleGuardAccess = "pending" | "unauthenticated" | "wrong-portal" | "forbidden" | "allowed";

export function resolveRoleGuardAccess({
  status,
  authorized,
  userRole,
  roles,
  capabilityRequired,
  capabilityAllowed,
}: {
  status: AuthStatus;
  authorized: boolean;
  userRole: InternalRole | null;
  roles: readonly InternalRole[];
  capabilityRequired: boolean;
  capabilityAllowed: boolean;
}): RoleGuardAccess {
  if (["initializing", "authenticating", "verifying-login", "verifying-session", "logging-out"].includes(status)) return "pending";
  if (!authorized) return "unauthenticated";
  if (!userRole || !roles.includes(userRole)) return "wrong-portal";
  if (capabilityRequired && !capabilityAllowed) return "forbidden";
  return "allowed";
}
