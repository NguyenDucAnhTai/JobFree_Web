import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminApiError } from "../../../api/admin/adminApiClient";
import type { ExportsFilterState } from "../reports/reports.query";
import type { ExportJob, ExportsEnvelope } from "../reports/reports.schema";
import { reportsService } from "../reports/reports.service";
import { toAdminApiError, useAdminResource } from "../reports/useAdminResource";
import { EXPORTS_POLL_INTERVAL_MS, hasActiveExports, mergeExportPages } from "./exports.url";
import { useSettledPolling } from "./useSettledPolling";

// Trang nối thêm gắn với đúng object trang đầu đã tải: trang đầu tải lại (làm mới, đổi bộ lọc)
// thì object đổi, các trang cũ và trạng thái "đang tải thêm" tự bị bỏ.
type MorePages = { base: ExportsEnvelope; items: ExportJob[]; nextCursor: string | null; hasMore: boolean };
type MoreStatus = { base: ExportsEnvelope; loading: boolean; error: AdminApiError | null };

/**
 * EX-002 có phân trang cursor: trang đầu qua useAdminResource (đổi bộ lọc = đổi `key` = tải lại từ đầu),
 * các trang sau nối thêm bằng "Tải thêm". Còn export QUEUED/RUNNING ở trang đầu thì làm mới trang đầu
 * 15 giây sau mỗi lần tải xong (PRD AD-18a), chỉ khi tab đang hiển thị. Đã nối thêm trang thì tạm dừng
 * tự làm mới (làm mới chỉ cập nhật được trang đầu); "Làm mới" đưa về trang đầu. `key = null` thì không gọi API.
 */
export function useExportsList(filters: ExportsFilterState, key: string | null) {
  const { state, reload } = useAdminResource<ExportsEnvelope>(key, (signal) => reportsService.listExports(filters, null, signal));
  const [more, setMore] = useState<MorePages | null>(null);
  const [moreStatus, setMoreStatus] = useState<MoreStatus | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const first = state.status === "ready" && state.key === key ? state.data : null;

  // Trang đầu đổi (hoặc unmount) thì hủy request "Tải thêm" đang chạy theo cursor cũ.
  useEffect(() => () => controllerRef.current?.abort(), [first]);

  const currentMore = first && more?.base === first ? more : null;
  const currentStatus = first && moreStatus?.base === first ? moreStatus : null;
  const loadingMore = currentStatus?.loading ?? false;
  const items = first ? mergeExportPages(first.data, currentMore?.items ?? []) : [];
  const nextCursor = currentMore ? currentMore.nextCursor : first?.page.nextCursor ?? null;
  const hasMore = Boolean(nextCursor) && (currentMore ? currentMore.hasMore : first?.page.hasMore ?? false);
  const extended = currentMore !== null || loadingMore;
  const polling = first !== null && !extended && hasActiveExports(first.data);
  const pollingPaused = first !== null && extended && hasActiveExports(items);

  useSettledPolling(polling, !(state.status === "ready" && state.refreshing), reload, EXPORTS_POLL_INTERVAL_MS);

  const loadMore = useCallback(() => {
    if (first === null || !nextCursor || loadingMore) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const base = first;
    const loaded = currentMore?.items ?? [];
    setMoreStatus({ base, loading: true, error: null });
    reportsService.listExports(filters, nextCursor, controller.signal)
      .then((envelope) => {
        if (controller.signal.aborted) return;
        setMore({ base, items: [...loaded, ...envelope.data], nextCursor: envelope.page.nextCursor, hasMore: envelope.page.hasMore });
        setMoreStatus({ base, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setMoreStatus({ base, loading: false, error: toAdminApiError(error) });
      });
  }, [first, nextCursor, loadingMore, currentMore?.items, filters]);

  return {
    state,
    reload,
    items,
    hasMore,
    loadMore,
    loadingMore,
    loadMoreError: currentStatus?.error ?? null,
    polling,
    pollingPaused,
  };
}
