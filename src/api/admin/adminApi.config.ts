import {
  AdminApiError,
  createAdminApiClient,
  type AdminApiClient,
  type AdminApiStreamConfig,
  type AdminTokenProvider,
} from "./adminApiClient.ts";

let tokenProvider: AdminTokenProvider = () => null;
let client: AdminApiClient | undefined;
let authErrorHandler: ((error: AdminApiError) => Promise<void>) | undefined;
let sessionSignalProvider: () => AbortSignal | undefined = () => undefined;
export type AdminApiAuthorizationState = "bootstrap" | "verified" | "denied";
let authorizationStateProvider: () => AdminApiAuthorizationState = () => "denied";

export function isAdminApiRequestAllowed(
  method: string,
  path: string,
  state: AdminApiAuthorizationState,
): boolean {
  const isSessionContext = method === "GET" && path.replace(/^\//, "") === "session-context";
  return isSessionContext ? state === "bootstrap" : state === "verified";
}

export function shouldRefreshAdminAuthorization(error: AdminApiError): boolean {
  return error.status === 401 ||
    (error.status === 403 && error.backendCode === "CAPABILITY_REQUIRED");
}

export function isAdminApiResponseCurrent(
  isSessionContext: boolean,
  signal: AbortSignal | undefined,
  state: AdminApiAuthorizationState,
): boolean {
  return !signal?.aborted && (isSessionContext || state === "verified");
}

export function configureAdminTokenProvider(provider: AdminTokenProvider): void {
  tokenProvider = provider;
  client = undefined;
}

export function configureAdminApiAuthErrorHandler(
  handler: (error: AdminApiError) => Promise<void>,
): void {
  authErrorHandler = handler;
}

export function configureAdminApiSessionSignalProvider(
  provider: () => AbortSignal | undefined,
): void {
  sessionSignalProvider = provider;
}

export function configureAdminApiAuthorizationStateProvider(
  provider: () => AdminApiAuthorizationState,
): void {
  authorizationStateProvider = provider;
}

function getAdminApiOrigin(): string {
  const origin = import.meta.env.VITE_ADMIN_API_ORIGIN;
  if (!origin) {
    throw new Error("Missing environment variable: VITE_ADMIN_API_ORIGIN");
  }
  if (import.meta.env.PROD && !origin.startsWith("https://")) {
    throw new Error("VITE_ADMIN_API_ORIGIN must use HTTPS in production.");
  }
  return origin;
}

export function isAdminApiConfigured(): boolean {
  try {
    createAdminApiClient({
      origin: getAdminApiOrigin(),
      tokenProvider: () => null,
      allowLoopbackHttp: import.meta.env.DEV,
    });
    return true;
  } catch {
    return false;
  }
}

export const adminApi: AdminApiClient = {
  async request<TResponse>(...args: Parameters<AdminApiClient["request"]>) {
    const [method, path, requestConfig = {}] = args;
    const isSessionContext = method === "GET" && path.replace(/^\//, "") === "session-context";
    const authorizationState = authorizationStateProvider();
    if (!isAdminApiRequestAllowed(method, path, authorizationState)) {
      throw new AdminApiError("A verified Admin authorization context is required.", "authentication");
    }
    client ??= createAdminApiClient({
      origin: getAdminApiOrigin(),
      tokenProvider: () => tokenProvider(),
      allowLoopbackHttp: import.meta.env.DEV,
    });
    const sessionSignal = sessionSignalProvider();
    const signal = requestConfig.signal && sessionSignal
      ? AbortSignal.any([requestConfig.signal, sessionSignal])
      : requestConfig.signal ?? sessionSignal;
    try {
      const response = await client.request<TResponse>(method, path, { ...requestConfig, signal });
      if (!isAdminApiResponseCurrent(isSessionContext, signal, authorizationStateProvider())) {
        throw new AdminApiError("The request belongs to an expired authorization context.", "cancelled");
      }
      return response;
    } catch (error) {
      if (
        !isSessionContext &&
        error instanceof AdminApiError &&
        !signal?.aborted &&
        shouldRefreshAdminAuthorization(error)
      ) {
        await authErrorHandler?.(error);
      }
      throw error;
    }
  },
  async openStream(path: string, requestConfig: AdminApiStreamConfig = {}) {
    const authorizationState = authorizationStateProvider();
    if (!isAdminApiRequestAllowed("GET", path, authorizationState)) {
      throw new AdminApiError("A verified Admin authorization context is required.", "authentication");
    }
    client ??= createAdminApiClient({
      origin: getAdminApiOrigin(),
      tokenProvider: () => tokenProvider(),
      allowLoopbackHttp: import.meta.env.DEV,
    });
    const sessionSignal = sessionSignalProvider();
    const signal = requestConfig.signal && sessionSignal
      ? AbortSignal.any([requestConfig.signal, sessionSignal])
      : requestConfig.signal ?? sessionSignal;
    try {
      const response = await client.openStream(path, { ...requestConfig, signal });
      if (!isAdminApiResponseCurrent(false, signal, authorizationStateProvider())) {
        await response.body?.cancel();
        throw new AdminApiError("The request belongs to an expired authorization context.", "cancelled");
      }
      return response;
    } catch (error) {
      if (error instanceof AdminApiError && !signal?.aborted && shouldRefreshAdminAuthorization(error)) {
        await authErrorHandler?.(error);
      }
      throw error;
    }
  },
};
