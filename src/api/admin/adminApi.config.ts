import {
  createAdminApiClient,
  type AdminApiClient,
  type AdminTokenProvider,
} from "./adminApiClient";

let tokenProvider: AdminTokenProvider = () => null;
let client: AdminApiClient | undefined;

export function configureAdminTokenProvider(provider: AdminTokenProvider): void {
  tokenProvider = provider;
  client = undefined;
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

export const adminApi: AdminApiClient = {
  request<TResponse>(...args: Parameters<AdminApiClient["request"]>) {
    client ??= createAdminApiClient({
      origin: getAdminApiOrigin(),
      tokenProvider: () => tokenProvider(),
      allowLoopbackHttp: import.meta.env.DEV,
    });
    return client.request<TResponse>(...args);
  },
};
