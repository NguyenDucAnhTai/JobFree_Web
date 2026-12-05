import { useEffect } from "react";

/**
 * Gọi `reload` sau `intervalMs` tính từ lúc lần tải trước xong (`settled`), không theo nhịp cố định,
 * nên request chậm không bị lần poll kế tiếp hủy giữa chừng. Tab bị ẩn thì chờ tới khi hiện lại mới tải.
 */
export function useSettledPolling(enabled: boolean, settled: boolean, reload: () => void, intervalMs: number) {
  useEffect(() => {
    if (!enabled || !settled) return undefined;
    let waitingForVisible = false;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", onVisible);
      waitingForVisible = false;
      reload();
    };
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") {
        reload();
        return;
      }
      waitingForVisible = true;
      document.addEventListener("visibilitychange", onVisible);
    }, intervalMs);
    return () => {
      window.clearTimeout(timer);
      if (waitingForVisible) document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, settled, reload, intervalMs]);
}
