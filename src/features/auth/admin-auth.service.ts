import type { AuthChangeEvent } from "@supabase/supabase-js";
import { adminApi } from "../../api/admin/adminApi.config.ts";
import type { ApiEnvelope } from "../../api/admin/adminApi.types.ts";
import { adminSessionContextEnvelopeSchema, type VerifiedAdminPrincipal } from "./admin-session-context.schema.ts";
import { getAdminSupabaseClient, type AdminAuthSession } from "./admin-supabase.client.ts";

export type AdminAuthListener = (event: AuthChangeEvent, session: AdminAuthSession | null) => void;

export const adminAuthService = {
  isConfigured(): boolean {
    try {
      getAdminSupabaseClient();
      return true;
    } catch {
      return false;
    }
  },

  async getSession(): Promise<AdminAuthSession | null> {
    const { data, error } = await getAdminSupabaseClient().auth.getSession();
    if (error) throw new Error("Admin session is unavailable.");
    return data.session;
  },

  async signIn(email: string, password: string): Promise<AdminAuthSession> {
    const { data, error } = await getAdminSupabaseClient().auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      throw new AdminAuthFailure(classifyAdminSignInFailure(error));
    }
    return data.session;
  },

  async refreshSession(): Promise<AdminAuthSession | null> {
    const { data, error } = await getAdminSupabaseClient().auth.refreshSession();
    if (error) throw new AdminAuthFailure("session-verification");
    return data.session;
  },

  async signOut(scope: "global" | "local" = "global"): Promise<boolean> {
    const { error } = await getAdminSupabaseClient().auth.signOut({ scope });
    return !error;
  },

  subscribe(listener: AdminAuthListener): () => void {
    const { data } = getAdminSupabaseClient().auth.onAuthStateChange(listener);
    return () => data.subscription.unsubscribe();
  },

  async getSessionContext(signal: AbortSignal): Promise<VerifiedAdminPrincipal> {
    const envelope = await adminApi.request<ApiEnvelope<unknown>>("GET", "/session-context", { signal });
    const parsed = adminSessionContextEnvelopeSchema.safeParse(envelope);
    if (!parsed.success) {
      const invalidRole = parsed.error.issues.some((issue) => issue.path.join(".") === "data.roles");
      const traceId = typeof envelope === "object" && envelope !== null && "meta" in envelope &&
        typeof envelope.meta === "object" && envelope.meta !== null && "traceId" in envelope.meta &&
        typeof envelope.meta.traceId === "string" ? envelope.meta.traceId : undefined;
      throw new AdminAuthFailure(invalidRole ? "invalid-role" : "session-verification", traceId);
    }

    const session = await this.getSession();
    if (!session || parsed.data.principal.authSubject !== session.user.id) {
      throw new AdminAuthFailure("session-verification");
    }
    return parsed.data.principal;
  },
};

export type AdminAuthFailureCode =
  | "invalid-credentials"
  | "login-rejected"
  | "network"
  | "service-unavailable"
  | "authorization-unavailable"
  | "access-denied"
  | "invalid-role"
  | "session-verification"
  | "logged-out-remotely";

export function classifyAdminSignInFailure(error: unknown): AdminAuthFailureCode {
  if (!error || typeof error !== "object") return "network";
  const details = error as { code?: unknown; status?: unknown };
  if (details.code === "invalid_credentials") return "invalid-credentials";
  if (typeof details.status === "number" && details.status >= 500) return "service-unavailable";
  if (typeof details.status === "number" && details.status >= 400) return "login-rejected";
  return "network";
}

export class AdminAuthFailure extends Error {
  readonly code: AdminAuthFailureCode;
  readonly traceId?: string;

  constructor(code: AdminAuthFailureCode, traceId?: string) {
    super(code);
    this.name = "AdminAuthFailure";
    this.code = code;
    this.traceId = traceId && /^[a-zA-Z0-9_-]{1,64}$/.test(traceId) ? traceId : undefined;
  }
}
