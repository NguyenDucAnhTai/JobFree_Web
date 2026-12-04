import { create } from "zustand";
import {
  configureAdminApiAuthorizationStateProvider,
  configureAdminApiAuthErrorHandler,
  configureAdminApiSessionSignalProvider,
} from "../api/admin/adminApi.config.ts";
import { AdminApiError } from "../api/admin/adminApiClient.ts";
import type { InternalUser } from "../models/internal-user.model.ts";
import {
  AdminAuthFailure,
  adminAuthService,
  type AdminAuthListener,
} from "../features/auth/admin-auth.service.ts";
import type { AdminAuthSession } from "../features/auth/admin-supabase.client.ts";

export type AuthStatus =
  | "initializing"
  | "unauthenticated"
  | "authenticating"
  | "verifying-login"
  | "verifying-session"
  | "authenticated"
  | "unavailable"
  | "logging-out";

export interface AuthServicePort {
  isConfigured(): boolean;
  getSession(): Promise<AdminAuthSession | null>;
  signIn(email: string, password: string): Promise<AdminAuthSession>;
  refreshSession(): Promise<AdminAuthSession | null>;
  signOut(scope?: "global" | "local"): Promise<boolean>;
  subscribe(listener: AdminAuthListener): () => void;
  getSessionContext(signal: AbortSignal): Promise<InternalUser>;
}

interface AuthState {
  user: InternalUser | null;
  status: AuthStatus;
  isInitialized: boolean;
  lastMessage: string | null;
  initialize: () => Promise<void>;
  login: (values: { email: string; password: string }) => Promise<InternalUser>;
  logout: () => Promise<void>;
  refreshAuthorization: () => Promise<void>;
  handleApiAuthError: (error: AdminApiError) => Promise<void>;
  hasCapability: (capability: string) => boolean;
  hasAnyCapability: (capabilities: readonly string[]) => boolean;
  hasAllCapabilities: (capabilities: readonly string[]) => boolean;
}

class StaleAuthOperation extends Error {}

const LOGOUT_FENCE_KEY = "jobfree.admin.logout-fence";

function readLogoutFence(): boolean {
  try { return typeof localStorage !== "undefined" && localStorage.getItem(LOGOUT_FENCE_KEY) === "1"; }
  catch { return false; }
}

function writeLogoutFence(enabled: boolean): void {
  try {
    if (typeof localStorage === "undefined") return;
    if (enabled) localStorage.setItem(LOGOUT_FENCE_KEY, "1");
    else localStorage.removeItem(LOGOUT_FENCE_KEY);
  } catch { /* The in-memory authorization gate remains fail-closed. */ }
}

function safeFailure(error: unknown): AdminAuthFailure {
  if (error instanceof AdminAuthFailure) return error;
  if (error instanceof AdminApiError) {
    if (error.status === 403) return new AdminAuthFailure("access-denied", error.traceId);
    if (error.status === 503 || error.kind === "dependency-unavailable") {
      return new AdminAuthFailure("service-unavailable", error.traceId);
    }
    if ((error.status ?? 0) >= 500 && error.kind === "server") {
      return new AdminAuthFailure("authorization-unavailable", error.traceId);
    }
    if (error.kind === "network" || error.kind === "timeout") {
      return new AdminAuthFailure("network", error.traceId);
    }
    if (error.status === 401) return new AdminAuthFailure("session-verification", error.traceId);
    return new AdminAuthFailure("session-verification", error.traceId);
  }
  return new AdminAuthFailure("session-verification");
}

function sameCapabilities(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value) => right.includes(value));
}

export function isCurrentAuthorization(status: AuthStatus, user: InternalUser | null): user is InternalUser {
  if (status !== "authenticated" || !user) return false;
  return !user.sessionNotAfter || Date.parse(user.sessionNotAfter) > Date.now();
}

export function createAuthStore(service: AuthServicePort = adminAuthService) {
  let generation = 0;
  let initialization: Promise<void> | undefined;
  let unsubscribe: (() => void) | undefined;
  let activeLoginOperation: number | undefined;
  let logoutFence = readLogoutFence();
  let bootstrapOperation: number | undefined;
  let pendingContext: { token: string; generation: number; promise: Promise<InternalUser> } | undefined;
  let contextRefresh: { generation: number; promise: Promise<void> } | undefined;
  let unauthorizedRefresh: { generation: number; promise: Promise<void> } | undefined;
  let authorizationRecovery: { generation: number; subject?: string } | undefined;
  let authMutationQueue = Promise.resolve();
  let sessionRequestScope = new AbortController();
  let authorizationExpiryTimer: ReturnType<typeof setTimeout> | undefined;
  let authorizationExpiryVersion = 0;
  const pendingRequests = new Set<AbortController>();

  const cancelPendingRequests = () => {
    for (const controller of pendingRequests) controller.abort();
    pendingRequests.clear();
  };

  const clearAuthorizationExpiry = () => {
    authorizationExpiryVersion += 1;
    if (authorizationExpiryTimer) clearTimeout(authorizationExpiryTimer);
    authorizationExpiryTimer = undefined;
  };

  const rotateRequestScope = () => {
    sessionRequestScope.abort();
    sessionRequestScope = new AbortController();
    clearAuthorizationExpiry();
    cancelPendingRequests();
  };

  const runAuthMutation = <T,>(mutation: () => Promise<T>): Promise<T> => {
    const result = authMutationQueue.then(mutation, mutation);
    authMutationQueue = result.then(() => undefined, () => undefined);
    return result;
  };

  const store = create<AuthState>((set, get) => {
    const clearLocalSession = async () => {
      try {
        await runAuthMutation(() => service.signOut("local"));
      } catch {
        // Local authorization is already cleared; SDK cleanup is best-effort.
      }
    };

    const setUnauthenticated = (lastMessage: string | null = null) => {
      generation += 1;
      authorizationRecovery = undefined;
      rotateRequestScope();
      set({ user: null, status: "unauthenticated", isInitialized: true, lastMessage });
    };

    const scheduleAuthorizationExpiry = (user: InternalUser, operation: number) => {
      clearAuthorizationExpiry();
      if (!user.sessionNotAfter) return;
      const expiresAt = Date.parse(user.sessionNotAfter);
      const version = authorizationExpiryVersion;
      const expireOrRecheck = () => {
        if (operation !== generation || version !== authorizationExpiryVersion) return;
        const remaining = expiresAt - Date.now();
        if (remaining > 0) {
          authorizationExpiryTimer = setTimeout(expireOrRecheck, Math.min(remaining, 2_000_000_000));
        } else {
          setUnauthenticated();
        }
      };
      authorizationExpiryTimer = setTimeout(expireOrRecheck, Math.max(0, Math.min(expiresAt - Date.now(), 2_000_000_000)));
    };

    const verifySession = (session: AdminAuthSession, operation: number): Promise<InternalUser> => {
      const pending = pendingContext;
      if (pending?.token === session.access_token && pending.generation === operation) {
        return pending.promise;
      }

      const controller = new AbortController();
      pendingRequests.add(controller);
      bootstrapOperation = operation;
      const promise = (async () => {
        try {
          let candidate = session;
          for (let attempt = 0; attempt < 2; attempt += 1) {
            const user = await service.getSessionContext(controller.signal);
            const latestSession = await service.getSession();
            if (operation !== generation) throw new StaleAuthOperation();
            if (!latestSession || latestSession.user.id !== candidate.user.id) throw new AdminAuthFailure("session-verification");
            if (latestSession.access_token !== candidate.access_token) {
              candidate = latestSession;
              if (pendingContext?.generation === operation) pendingContext.token = candidate.access_token;
              continue;
            }
            if (user.authSubject !== candidate.user.id || (user.sessionNotAfter && Date.parse(user.sessionNotAfter) <= Date.now())) {
              throw new AdminAuthFailure("session-verification");
            }

            const previous = get().user;
            if (previous && (previous.role !== user.role || !sameCapabilities(previous.capabilities, user.capabilities))) {
              rotateRequestScope();
            }
            authorizationRecovery = undefined;
            set({ user, status: "authenticated", isInitialized: true, lastMessage: null });
            scheduleAuthorizationExpiry(user, operation);
            return user;
          }
          throw new AdminAuthFailure("session-verification");
        } finally {
          if (bootstrapOperation === operation) bootstrapOperation = undefined;
          pendingRequests.delete(controller);
        }
      })();
      pendingContext = { token: session.access_token, generation: operation, promise };
      void promise.finally(() => {
        if (pendingContext?.promise === promise) pendingContext = undefined;
      }).catch(() => undefined);
      return promise;
    };

    const recoverVerification = async (session: AdminAuthSession, operation: number) => {
      try {
        await verifySession(session, operation);
      } catch (error) {
        if (operation !== generation || error instanceof StaleAuthOperation) return;
        const failure = safeFailure(error);
        set({
          user: null,
          status: failure.code === "access-denied" ? "unauthenticated" : "unavailable",
          isInitialized: true,
        });
      }
    };

    const handleAuthChange: AdminAuthListener = (event, session) => {
      if (event === "SIGNED_OUT") {
        if (get().status === "logging-out") return;
        setUnauthenticated();
        return;
      }
      if (!session || logoutFence || get().status === "logging-out" ||
        get().status === "authenticating" || activeLoginOperation !== undefined ||
        !["SIGNED_IN", "TOKEN_REFRESHED", "USER_UPDATED"].includes(event)) {
        return;
      }

      if (
        authorizationRecovery?.generation === generation &&
        authorizationRecovery.subject === session.user.id
      ) return;

      const operation = ++generation;
      rotateRequestScope();
      const current = get().user;
      const sameAccount = current?.authSubject === session.user.id;
      set({
        user: sameAccount ? current : null,
        status: "verifying-session",
        isInitialized: true,
      });
      setTimeout(() => void recoverVerification(session, operation), 0);
    };

    const handleApiAuthError = async (error: AdminApiError) => {
      if (error.status === 403 && error.backendCode === "CAPABILITY_REQUIRED") {
        await get().refreshAuthorization();
        return;
      }
      if (error.status !== 401) return;
      if (unauthorizedRefresh?.generation === generation) return unauthorizedRefresh.promise;

      const operation = ++generation;
      const subject = get().user?.authSubject;
      rotateRequestScope();
      authorizationRecovery = { generation: operation, subject };
      bootstrapOperation = operation;
      set({ user: null, status: "verifying-session", isInitialized: true, lastMessage: null });
      const promise = (async () => {
        try {
          const session = await runAuthMutation(() => service.refreshSession());
          if (operation !== generation) return;
          if (!session) {
            await runAuthMutation(() => service.signOut("local"));
            if (operation === generation) setUnauthenticated();
            return;
          }
          if (authorizationRecovery?.generation === operation) authorizationRecovery.subject = session.user.id;
          await verifySession(session, operation);
        } catch (refreshError) {
          if (operation !== generation || refreshError instanceof StaleAuthOperation) return;
          const failure = safeFailure(refreshError);
          await runAuthMutation(() => service.signOut("local"));
          if (operation !== generation) return;
          authorizationRecovery = undefined;
          set({
            user: null,
            status: failure.code === "access-denied" ? "unauthenticated" : "unavailable",
            isInitialized: true,
          });
        }
      })();
      unauthorizedRefresh = { generation: operation, promise };
      void promise.finally(() => {
        if (unauthorizedRefresh?.promise === promise) unauthorizedRefresh = undefined;
      });
      return promise;
    };

    configureAdminApiAuthErrorHandler(handleApiAuthError);
    configureAdminApiSessionSignalProvider(() => sessionRequestScope.signal);
    configureAdminApiAuthorizationStateProvider(() => {
      const state = get();
      if (isCurrentAuthorization(state.status, state.user)) return "verified";
      return ["verifying-session", "verifying-login"].includes(state.status) && bootstrapOperation === generation
        ? "bootstrap"
        : "denied";
    });

    return {
      user: null,
      status: "initializing",
      isInitialized: false,
      lastMessage: null,
      handleApiAuthError,

      initialize: () => {
        if (initialization) return initialization;
        initialization = (async () => {
          const operation = generation;
          set({ status: "initializing", isInitialized: false });
          if (!service.isConfigured()) {
            set({ user: null, status: "unavailable", isInitialized: true });
            return;
          }

          if (logoutFence) {
            await clearLocalSession();
            if (operation === generation) set({ user: null, status: "unauthenticated", isInitialized: true });
            return;
          }

          try {
            unsubscribe ??= service.subscribe(handleAuthChange);
            const session = await service.getSession();
            if (operation !== generation) return;
            if (!session) {
              set({ user: null, status: "unauthenticated", isInitialized: true });
              return;
            }
            set({ status: "verifying-session" });
            await recoverVerification(session, operation);
          } catch {
            if (operation !== generation) return;
            set({ user: null, status: "unavailable", isInitialized: true });
          }
        })().finally(() => {
          initialization = undefined;
        });
        return initialization;
      },

      login: async (values) => {
        const operation = ++generation;
        rotateRequestScope();
        set({ user: null, status: "authenticating", isInitialized: true, lastMessage: null });
        activeLoginOperation = operation;
        let session: AdminAuthSession | undefined;
        try {
          if (!service.isConfigured()) throw new AdminAuthFailure("service-unavailable");
          unsubscribe ??= service.subscribe(handleAuthChange);
          session = await runAuthMutation(() => {
            if (operation !== generation) throw new StaleAuthOperation();
            return service.signIn(values.email, values.password);
          });
          if (operation !== generation) throw new StaleAuthOperation();
          set({ status: "verifying-login" });
          const user = await verifySession(session, operation);
          if (operation === generation) {
            logoutFence = false;
            writeLogoutFence(false);
          }
          return user;
        } catch (error) {
          if (session && operation === generation) {
            await runAuthMutation(() => service.signOut("local"));
          }
          if (operation === generation && !(error instanceof StaleAuthOperation)) {
            const failure = safeFailure(error);
            set({
              user: null,
              status: failure.code === "invalid-credentials" || failure.code === "access-denied"
              ? "unauthenticated"
                : "unavailable",
              isInitialized: true,
            });
            throw failure;
          }
          throw error;
        } finally {
          if (activeLoginOperation === operation) activeLoginOperation = undefined;
        }
      },

      logout: async () => {
        const operation = ++generation;
        logoutFence = true;
        writeLogoutFence(true);
        rotateRequestScope();
        set({ user: null, status: "logging-out", isInitialized: true, lastMessage: null });
        let globalLogoutConfirmed: boolean;
        try {
          globalLogoutConfirmed = await runAuthMutation(() => service.signOut("global"));
        } catch {
          globalLogoutConfirmed = false;
        }
        if (operation !== generation) return;
        if (!globalLogoutConfirmed) {
          try { await runAuthMutation(() => service.signOut("local")); } catch { /* Local authorization is already cleared. */ }
        }
        if (operation !== generation) return;
        set({
          user: null,
          status: "unauthenticated",
          isInitialized: true,
          lastMessage: globalLogoutConfirmed
            ? null
            : "Đã đăng xuất trên thiết bị này, nhưng chưa xác nhận được đăng xuất trên các thiết bị khác.",
        });
      },

      refreshAuthorization: () => {
        if (contextRefresh?.generation === generation) return contextRefresh.promise;
        const operation = ++generation;
        const subject = get().user?.authSubject;
        rotateRequestScope();
        authorizationRecovery = { generation: operation, subject };
        bootstrapOperation = operation;
        set({ user: null, status: "verifying-session", isInitialized: true, lastMessage: null });
        const promise = (async () => {
          try {
            const session = await service.getSession();
            if (operation !== generation) return;
            if (!session) {
              await clearLocalSession();
              if (operation === generation) setUnauthenticated();
              return;
            }
            if (authorizationRecovery?.generation === operation) authorizationRecovery.subject = session.user.id;
            await verifySession(session, operation);
          } catch (error) {
            if (operation !== generation || error instanceof StaleAuthOperation) return;
            const failure = safeFailure(error);
            if (failure.code === "access-denied") await clearLocalSession();
            if (operation !== generation) return;
            authorizationRecovery = undefined;
            set({
              user: null,
              status: failure.code === "access-denied" ? "unauthenticated" : "unavailable",
              isInitialized: true,
            });
          }
        })();
        contextRefresh = { generation: operation, promise };
        void promise.finally(() => {
          if (contextRefresh?.promise === promise) contextRefresh = undefined;
        });
        return promise;
      },

      hasCapability: (capability) => {
        const { status, user } = get();
        return isCurrentAuthorization(status, user) && user.capabilities.includes(capability);
      },
      hasAnyCapability: (capabilities) => {
        const { status, user } = get();
        return capabilities.length > 0 && isCurrentAuthorization(status, user) && capabilities.some((capability) => user.capabilities.includes(capability));
      },
      hasAllCapabilities: (capabilities) => {
        const { status, user } = get();
        return isCurrentAuthorization(status, user) && capabilities.every((capability) => user.capabilities.includes(capability));
      },
    };
  });

  return store;
}

export const useAuthStore = createAuthStore();
