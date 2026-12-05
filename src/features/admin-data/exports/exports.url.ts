// Hàm thuần cho màn Export (AD-18a): đọc/ghi bộ lọc trong URL (PRD Admin Data mục 6), nhãn trạng thái, điều kiện tự làm mới.
// Không import React/env để test bằng node:test.
import { validateAdminDateRange } from "../../../components/admin/admin-date-range.ts";
import { EXPORT_STATES, type ExportsFilterState } from "../reports/reports.query.ts";

/** Tên query param trên URL màn hình (không phải query gửi backend). */
export const EXPORTS_URL_KEYS = {
  search: "q",
  state: "state",
  reportType: "reportType",
  from: "from",
  to: "to",
  detail: "export",
} as const;

/** PRD AD-18a: hàng đợi tự làm mới 15 giây khi còn export đang chạy. */
export const EXPORTS_POLL_INTERVAL_MS = 15_000;

const SEARCH_MAX = 100;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REPORT_TYPE_ID = /^[A-Za-z0-9._:-]{1,100}$/;

interface SearchParamsLike {
  get(name: string): string | null;
}

/** Đọc bộ lọc từ URL; giá trị sai định dạng bị bỏ qua thay vì gửi lên backend. */
export function readExportsFilters(params: SearchParamsLike): ExportsFilterState {
  const state = params.get(EXPORTS_URL_KEYS.state) ?? "";
  const reportType = params.get(EXPORTS_URL_KEYS.reportType) ?? "";
  const from = params.get(EXPORTS_URL_KEYS.from) ?? "";
  const to = params.get(EXPORTS_URL_KEYS.to) ?? "";
  return {
    search: (params.get(EXPORTS_URL_KEYS.search) ?? "").slice(0, SEARCH_MAX),
    state: (EXPORT_STATES as readonly string[]).includes(state) ? state : "",
    reportType: REPORT_TYPE_ID.test(reportType) ? reportType : "",
    from: DATE_ONLY.test(from) ? from : "",
    to: DATE_ONLY.test(to) ? to : "",
  };
}

/** Ghi bộ lọc vào URL, giữ các param khác; bỏ param rỗng. Trả về bản sao mới. */
export function writeExportsFilters(current: URLSearchParams, filters: ExportsFilterState): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const field of ["search", "state", "reportType", "from", "to"] as const) {
    const value = field === "search" ? filters.search.trim().slice(0, SEARCH_MAX) : filters[field];
    if (value) next.set(EXPORTS_URL_KEYS[field], value);
    else next.delete(EXPORTS_URL_KEYS[field]);
  }
  return next;
}

export function readExportDetailId(params: SearchParamsLike): string | null {
  const id = params.get(EXPORTS_URL_KEYS.detail);
  return id && UUID.test(id) ? id : null;
}

export function writeExportDetailId(current: URLSearchParams, id: string | null): URLSearchParams {
  const next = new URLSearchParams(current);
  if (id) next.set(EXPORTS_URL_KEYS.detail, id);
  else next.delete(EXPORTS_URL_KEYS.detail);
  return next;
}

export function countActiveExportsFilters(filters: ExportsFilterState): number {
  return [filters.search.trim(), filters.state, filters.reportType].filter(Boolean).length + (filters.from || filters.to ? 1 : 0);
}

export type ExportsDateRangeIssue = "incomplete" | "invalid";

/** Backend chỉ nhận đủ hai đầu và from < to; nửa khoảng thì báo người dùng thay vì âm thầm bỏ. */
export function exportsDateRangeIssue(filters: ExportsFilterState): ExportsDateRangeIssue | null {
  if (!filters.from && !filters.to) return null;
  if (!filters.from || !filters.to) return "incomplete";
  return validateAdminDateRange(filters.from, filters.to) ? "invalid" : null;
}

/** Khóa tải dữ liệu: đổi bộ lọc là đổi khóa (cursor gắn với bộ lọc nên phải tải lại từ đầu). */
export function exportsQueryKey(filters: ExportsFilterState): string {
  return JSON.stringify([filters.search.trim(), filters.state, filters.reportType, filters.from, filters.to]);
}

export type ExportStateTone = "success" | "warning" | "danger" | "info" | "neutral" | "unknown";

const STATE_PRESENTATION: Record<string, { label: string; tone: ExportStateTone }> = {
  QUEUED: { label: "Đang chờ", tone: "info" },
  RUNNING: { label: "Đang chạy", tone: "info" },
  READY: { label: "Sẵn sàng", tone: "success" },
  FAILED: { label: "Thất bại", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
  EXPIRED: { label: "Hết hạn", tone: "warning" },
};

/** Giá trị lạ giữ nguyên để hiển thị "Chưa ánh xạ", không đoán nghĩa. */
export function exportStatePresentation(state: string): { label: string; tone: ExportStateTone } {
  return STATE_PRESENTATION[state] ?? { label: state, tone: "unknown" };
}

export function isActiveExportState(state: string): boolean {
  return state === "QUEUED" || state === "RUNNING";
}

export function hasActiveExports(items: readonly { state: string }[]): boolean {
  return items.some((item) => isActiveExportState(item.state));
}

/** Ghép trang mới vào danh sách đang có, bỏ bản ghi trùng id (trang đầu được làm mới có thể đẩy dòng xuống trang sau). */
export function mergeExportPages<T extends { id: string }>(first: readonly T[], more: readonly T[]): T[] {
  const seen = new Set(first.map((item) => item.id));
  return [...first, ...more.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  })];
}
