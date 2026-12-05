import { useCallback, useEffect, useState } from "react";
import { AdminApiError } from "../../../api/admin/adminApiClient";

export type AdminResourceState<T> =
  | { status: "loading" }
  | { status: "ready"; key: string; data: T; refreshing: boolean }
  | { status: "error"; error: AdminApiError };

export function toAdminApiError(error: unknown): AdminApiError {
  return error instanceof AdminApiError ? error : new AdminApiError("The request failed unexpectedly.", "network");
}

export function isCancelled(error: unknown): boolean {
  return error instanceof AdminApiError && error.kind === "cancelled";
}

/**
 * Tải một tài nguyên GET qua `loader`, hủy request cũ khi `key` đổi hoặc unmount.
 * `reload()` giữ dữ liệu của cùng `key` trên màn hình và chỉ báo "đang cập nhật"; đổi `key` thì về trạng thái loading.
 * Lỗi luôn hiện ra (kèm traceId), không thay bằng dữ liệu giả. `key = null` thì không tải.
 */
type Settled<T> = {
  token: string;
  key: string;
  outcome: { ok: true; data: T } | { ok: false; error: AdminApiError };
};

export function useAdminResource<T>(key: string | null, loader: (signal: AbortSignal) => Promise<T>) {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [nonce, setNonce] = useState(0);
  const [lastKey, setLastKey] = useState(key);
  // Đổi key (kể cả A → null → A) là một lần tải mới: tăng nonce để kết quả cũ của cùng key
  // không bị coi là kết quả của request đang chạy.
  if (key !== lastKey) {
    setLastKey(key);
    setNonce((value) => value + 1);
  }
  // Mỗi lần tải có một token; trạng thái loading/refreshing suy ra từ token, không set trong effect.
  const token = key === null ? null : `${nonce}:${key}`;

  useEffect(() => {
    if (key === null || token === null) return undefined;
    const controller = new AbortController();
    loader(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSettled({ token, key, outcome: { ok: true, data } });
      })
      .catch((error: unknown) => {
        // Chỉ bỏ qua khi chính request này bị hủy; lỗi "cancelled" khác vẫn hiện ra để không kẹt loading.
        if (controller.signal.aborted) return;
        setSettled({ token, key, outcome: { ok: false, error: toAdminApiError(error) } });
      });
    return () => controller.abort();
    // loader được tạo lại mỗi render; token (key + nonce) là điều kiện tải lại.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  let state: AdminResourceState<T> = { status: "loading" };
  if (settled && token !== null) {
    if (settled.token === token) {
      state = settled.outcome.ok
        ? { status: "ready", key: settled.key, data: settled.outcome.data, refreshing: false }
        : { status: "error", error: settled.outcome.error };
    } else if (settled.key === key && settled.outcome.ok) {
      state = { status: "ready", key: settled.key, data: settled.outcome.data, refreshing: true };
    }
  }

  const reload = useCallback(() => setNonce((value) => value + 1), []);
  return { state, reload };
}
