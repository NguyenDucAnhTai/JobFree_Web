import type { AuthStatus } from "../../stores/auth.store.ts";

export function keepGuestContentMounted(status: AuthStatus): boolean {
  return status === "authenticating" || status === "verifying-login";
}
