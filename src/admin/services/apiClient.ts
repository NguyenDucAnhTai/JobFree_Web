import { adminApi } from "../../api/admin/adminApi.config";
import type { AdminApiMethod } from "../../api/admin/adminApiClient";

export { AdminApiError as ApiError } from "../../api/admin/adminApiClient";

export const apiClient = {
  fetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const method = (options.method ?? "GET").toUpperCase();
    if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      return Promise.reject(new Error(`Unsupported Admin API method: ${method}`));
    }

    const headers = new Headers(options.headers);
    const headerRecord: Record<string, string> = {};
    headers.forEach((value, name) => { headerRecord[name] = value; });
    return adminApi.request<T>(method as AdminApiMethod, endpoint, {
      data: options.body,
      headers: headerRecord,
      signal: options.signal ?? undefined,
    });
  }
};
