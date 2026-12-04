import { AdminApiError } from "../../api/admin/adminApiClient.ts";

export const IDENTITY_REVEAL_DISPLAY_MS = 60_000;

export function createIdentityRevealTimer(
  schedule: (callback: () => void, delay: number) => ReturnType<typeof setTimeout> = setTimeout,
  cancel: (timer: ReturnType<typeof setTimeout>) => void = clearTimeout,
) {
  let activeTimer: ReturnType<typeof setTimeout> | null = null;
  let generation = 0;

  return {
    schedule(callback: () => void, delay: number) {
      if (activeTimer !== null) cancel(activeTimer);
      const currentGeneration = ++generation;
      const timer = schedule(() => {
        if (currentGeneration !== generation) return;
        activeTimer = null;
        callback();
      }, delay);
      activeTimer = timer;
    },
    clear() {
      generation += 1;
      if (activeTimer !== null) cancel(activeTimer);
      activeTimer = null;
    },
  };
}

export function createIdentityRevealAttemptLifecycle() {
  let generation = 0;
  let active: { id: number; scope: string; controller: AbortController } | null = null;

  return {
    begin(scope: string) {
      if (!scope || active) return null;
      const controller = new AbortController();
      const id = ++generation;
      active = { id, scope, controller };
      return {
        id,
        signal: controller.signal,
        isCurrent(currentScope: string) {
          return Boolean(currentScope) && scope === currentScope && id === generation && active?.id === id && !controller.signal.aborted;
        },
      };
    },
    finish(id: number) {
      if (active?.id === id) active = null;
    },
    invalidate() {
      generation += 1;
      active?.controller.abort();
      active = null;
    },
  };
}

export function getIdentityRevealRemainingMs(expiresAt: number, now = Date.now()) {
  return Math.max(0, expiresAt - now);
}

export function getSafeIdentityRevealFailure(error: unknown): { message: string; traceId?: string; refreshQueue?: boolean } {
  if (!(error instanceof AdminApiError)) {
    return { message: "Không thể hoàn tất yêu cầu xem thông tin. Dữ liệu đầy đủ chưa được hiển thị." };
  }

  const message = error.kind === "authentication" ? "Phiên đăng nhập đã thay đổi. Hãy xác thực lại trước khi tiếp tục."
    : error.kind === "forbidden" ? "Tài khoản hiện tại không có quyền xem thông tin này."
    : error.kind === "not-found" ? "Không tìm thấy hồ sơ hoặc hồ sơ nằm ngoài phạm vi được phép xem."
    : error.kind === "conflict" ? "Hồ sơ không còn ở trạng thái phù hợp để xem. Hãy tải lại danh sách."
    : error.kind === "validation" ? "Lý do hoặc yêu cầu chưa hợp lệ. Hãy kiểm tra lại thông tin."
    : error.kind === "rate-limited" ? "Có quá nhiều yêu cầu. Hãy chờ trước khi chủ động thử lại."
    : error.kind === "cancelled" ? "Yêu cầu đã được hủy."
    : error.kind === "invalid-response" ? "Không thể xác nhận thông tin trả về. Dữ liệu đầy đủ không được hiển thị."
    : "Không thể xác nhận kết quả xem thông tin. Hãy kiểm tra trước khi gửi một yêu cầu mới.";
  const traceId = error.traceId && /^[0-9a-f]{32}$/.test(error.traceId) ? error.traceId : undefined;
  return { message, ...(traceId ? { traceId } : {}), ...(error.kind === "conflict" ? { refreshQueue: true } : {}) };
}
