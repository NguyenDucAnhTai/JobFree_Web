import axios, {
  type AxiosAdapter,
  type AxiosRequestConfig,
  type AxiosResponse,
  type Method,
} from "axios";

export const ADMIN_API_PREFIX = "/v1/internal";
export const DEFAULT_ADMIN_API_TIMEOUT_MS = 20_000;

export type AdminApiErrorKind =
  | "authentication"
  | "cancelled"
  | "conflict"
  | "dependency-unavailable"
  | "forbidden"
  | "http"
  | "invalid-response"
  | "network"
  | "not-found"
  | "rate-limited"
  | "server"
  | "timeout"
  | "validation";

export class AdminApiError extends Error {
  readonly kind: AdminApiErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly backendCode?: string;
  readonly traceId?: string;
  readonly responseData?: unknown;
  readonly responseHeaders?: unknown;

  constructor(
    message: string,
    kind: AdminApiErrorKind,
    status?: number,
    code?: string,
    responseData?: unknown,
    responseHeaders?: unknown,
    backendCode?: string,
    traceId?: string,
  ) {
    super(message);
    this.name = "AdminApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.responseData = responseData;
    this.responseHeaders = responseHeaders;
    this.backendCode = backendCode;
    this.traceId = traceId;
  }
}

export type AdminTokenProvider = () => string | null | Promise<string | null>;
export type AdminApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface AdminApiRequestConfig {
  params?: AxiosRequestConfig["params"];
  data?: unknown;
  headers?: AxiosRequestConfig["headers"];
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface AdminApiStreamConfig {
  params?: URLSearchParams;
  signal?: AbortSignal;
}

interface AdminApiClientOptions {
  origin: string;
  tokenProvider: AdminTokenProvider;
  allowLoopbackHttp?: boolean;
  adapter?: AxiosAdapter;
}

export interface AdminApiClient {
  request<TResponse = unknown>(
    method: AdminApiMethod,
    path: string,
    config?: AdminApiRequestConfig,
  ): Promise<TResponse>;
  openStream(path: string, config?: AdminApiStreamConfig): Promise<Response>;
}

function parseJsonResponse(response: AxiosResponse): unknown {
  const headers = response.headers;
  const contentType = String(headers["content-type"] ?? headers["Content-Type"] ?? "").toLowerCase();
  if (typeof response.data !== "string" || !contentType.includes("json")) return response.data;
  try {
    return JSON.parse(response.data) as unknown;
  } catch {
    throw new axios.AxiosError(
      "The server returned invalid JSON.",
      "ERR_INVALID_JSON_RESPONSE",
      response.config,
      undefined,
      response,
    );
  }
}

function validateOrigin(value: string, allowLoopbackHttp: boolean): string {
  let origin: URL;
  try {
    origin = new URL(value);
  } catch {
    throw new Error("VITE_ADMIN_API_ORIGIN must be an absolute Backend origin.");
  }

  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (
    !["https:", "http:"].includes(origin.protocol) ||
    (origin.protocol === "http:" && !(allowLoopbackHttp && isLoopback)) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("Admin API origin must be HTTPS (HTTP is allowed only for loopback development)." );
  }

  return origin.origin;
}

function normalizePath(path: string): string {
  if (
    !path ||
    path.trim() !== path ||
    path.split("").some((character) => {
      const code = character.charCodeAt(0);
      return code <= 31 || code === 127;
    }) ||
    path.startsWith("//") ||
    path.includes("\\") ||
    path.includes("?") ||
    path.includes("#") ||
    /^[a-z][a-z\d+.-]*:/i.test(path)
  ) {
    throw new Error("Admin API path must be a relative internal endpoint path.");
  }

  const relativePath = path.replace(/^\//, "");
  if (
    relativePath === ADMIN_API_PREFIX.slice(1) ||
    relativePath.startsWith(`${ADMIN_API_PREFIX.slice(1)}/`)
  ) {
    throw new Error(`Do not repeat the ${ADMIN_API_PREFIX} prefix in an Admin API path.`);
  }

  for (const segment of relativePath.split("/")) {
    let decoded: string;
    try {
      decoded = segment;
      while (decoded.includes("%")) decoded = decodeURIComponent(decoded);
    } catch {
      throw new Error("Admin API path contains invalid URL encoding.");
    }
    if (decoded === "." || decoded === ".." || decoded.includes("/") || decoded.includes("\\")) {
      throw new Error("Admin API path cannot contain traversal or encoded separators.");
    }
  }

  return relativePath;
}

function normalizeError(error: unknown): AdminApiError {
  if (error instanceof AdminApiError) return error;

  if (axios.isCancel(error)) {
    return new AdminApiError("The request was cancelled.", "cancelled");
  }

  if (!axios.isAxiosError(error)) {
    return new AdminApiError("The request failed unexpectedly.", "network");
  }

  const status = error.response?.status;
  const code = error.code;
  let responseData = error.response?.data;
  const responseHeaders = error.response?.headers;
  const contentType = String(responseHeaders?.["content-type"] ?? responseHeaders?.["Content-Type"] ?? "").toLowerCase();
  if (typeof responseData === "string" && contentType.includes("json")) {
    try {
      responseData = JSON.parse(responseData) as unknown;
    } catch {
      return new AdminApiError(
        "The server returned an invalid response.", "invalid-response", status,
        "ERR_INVALID_JSON_RESPONSE", error.response?.data, responseHeaders,
      );
    }
  }
  const problem = typeof responseData === "object" && responseData !== null
    ? responseData as Record<string, unknown>
    : undefined;
  const backendCode = typeof problem?.code === "string" ? problem.code : undefined;
  const traceHeader = responseHeaders?.["x-correlation-id"] ?? responseHeaders?.["X-Correlation-Id"];
  const traceId = typeof problem?.traceId === "string"
    ? problem.traceId
    : typeof traceHeader === "string" ? traceHeader : undefined;
  if (code === "ERR_CANCELED") {
    return new AdminApiError("The request was cancelled.", "cancelled", status, code);
  }
  if (code === "ECONNABORTED" || code === "ETIMEDOUT") {
    return new AdminApiError("The request timed out.", "timeout", status, code);
  }
  if (code === "ERR_INVALID_JSON_RESPONSE" || (code === "ERR_BAD_RESPONSE" && status === undefined)) {
    return new AdminApiError("The server returned an invalid response.", "invalid-response", status, code, responseData, responseHeaders);
  }
  if (status === undefined) {
    return new AdminApiError("The server could not be reached.", "network", undefined, code);
  }

  const kind: AdminApiErrorKind =
    status === 401 ? "authentication" :
    status === 403 ? "forbidden" :
    status === 404 ? "not-found" :
    status === 409 ? "conflict" :
    status === 400 || status === 422 ? "validation" :
    status === 429 ? "rate-limited" :
    status === 503 ? "dependency-unavailable" :
    status >= 500 ? "server" : "http";

  return new AdminApiError(
    "The server rejected the request.",
    kind,
    status,
    code,
    responseData,
    responseHeaders,
    backendCode,
    traceId,
  );
}

export function createAdminApiClient({
  origin,
  tokenProvider,
  allowLoopbackHttp = false,
  adapter,
}: AdminApiClientOptions): AdminApiClient {
  const safeOrigin = validateOrigin(origin, allowLoopbackHttp);
  const baseURL = `${safeOrigin}${ADMIN_API_PREFIX}/`;
  const client = axios.create({
    baseURL,
    timeout: DEFAULT_ADMIN_API_TIMEOUT_MS,
    withCredentials: false,
    adapter,
    transformResponse: [(data) => data],
  });

  return {
    async request<TResponse = unknown>(
      method: AdminApiMethod,
      path: string,
      config: AdminApiRequestConfig = {},
    ): Promise<TResponse> {
      const safePath = normalizePath(path);
      let token: string | null;
      try {
        if (config.signal?.aborted) throw new axios.CanceledError();
        const pendingToken = Promise.resolve().then(tokenProvider);
        if (!config.signal) {
          token = await pendingToken;
        } else {
          let onAbort: (() => void) | undefined;
          try {
            token = await Promise.race([
              pendingToken,
              new Promise<never>((_, reject) => {
                onAbort = () => reject(new axios.CanceledError());
                config.signal!.addEventListener("abort", onAbort, { once: true });
                if (config.signal!.aborted) onAbort();
              }),
            ]);
          } finally {
            if (onAbort) config.signal.removeEventListener("abort", onAbort);
          }
        }
      } catch (error) {
        if (axios.isCancel(error)) throw normalizeError(error);
        throw new AdminApiError("The Admin session could not provide an access token.", "authentication");
      }
      if (!token?.trim()) {
        throw new AdminApiError("An Admin access token is required.", "authentication");
      }

      const headers = new axios.AxiosHeaders();
      for (const [name, value] of Object.entries(config.headers ?? {})) {
        if (value !== undefined) headers.set(name, value);
      }
      headers.delete("Authorization");
      headers.set("Authorization", `Bearer ${token}`);

      try {
        const response = await client.request<TResponse>({
          method: method as Method,
          url: safePath,
          params: config.params,
          data: config.data,
          headers,
          signal: config.signal,
          timeout: config.timeoutMs ?? DEFAULT_ADMIN_API_TIMEOUT_MS,
        });
        return parseJsonResponse(response) as TResponse;
      } catch (error) {
        throw normalizeError(error);
      }
    },
    async openStream(path, config = {}) {
      const safePath = normalizePath(path);
      let token: string | null;
      try {
        if (config.signal?.aborted) throw new axios.CanceledError();
        const pendingToken = Promise.resolve().then(tokenProvider);
        if (!config.signal) token = await pendingToken;
        else {
          let onAbort: (() => void) | undefined;
          try {
            token = await Promise.race([
              pendingToken,
              new Promise<never>((_, reject) => {
                onAbort = () => reject(new axios.CanceledError());
                config.signal!.addEventListener("abort", onAbort, { once: true });
                if (config.signal!.aborted) onAbort();
              }),
            ]);
          } finally {
            if (onAbort) config.signal.removeEventListener("abort", onAbort);
          }
        }
      } catch (error) {
        if (axios.isCancel(error)) throw normalizeError(error);
        throw new AdminApiError("The Admin session could not provide an access token.", "authentication");
      }
      if (!token?.trim()) throw new AdminApiError("An Admin access token is required.", "authentication");

      const url = new URL(`${baseURL}${safePath}`);
      config.params?.forEach((value, key) => url.searchParams.append(key, value));
      let response: Response;
      try {
        response = await fetch(url, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
          cache: "no-store",
          credentials: "omit",
          redirect: "error",
          signal: config.signal,
        });
      } catch (error) {
        if (config.signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) {
          throw new AdminApiError("The request was cancelled.", "cancelled");
        }
        throw new AdminApiError("The server could not be reached.", "network");
      }

      if (!response.ok) {
        let backendCode: string | undefined;
        try {
          const body: unknown = await response.clone().json();
          if (typeof body === "object" && body !== null && "code" in body && typeof body.code === "string") backendCode = body.code;
        } catch { /* Error responses may not contain JSON. */ }
        const status = response.status;
        const kind: AdminApiErrorKind = status === 401 ? "authentication" : status === 403 ? "forbidden" : status === 404 ? "not-found" : status === 429 ? "rate-limited" : status === 503 ? "dependency-unavailable" : status >= 500 ? "server" : "http";
        const traceId = response.headers.get("x-correlation-id") ?? undefined;
        throw new AdminApiError("The server rejected the stream request.", kind, status, undefined, undefined, { "retry-after": response.headers.get("retry-after") ?? undefined }, backendCode, traceId);
      }
      return response;
    },
  };
}
