// Hàm thuần dựng query EX-002 (lớp nối API, không chứa UI). Không import React/env để test bằng node:test.

export const EXPORTS_PAGE_SIZE = 20;
export const REPORT_TIMEZONE_OFFSET_HOURS = 7; // Asia/Ho_Chi_Minh, không có giờ mùa hè.

export const EXPORT_STATES = ["QUEUED", "RUNNING", "READY", "FAILED", "CANCELLED", "EXPIRED"] as const;

export interface ExportsFilterState {
  search: string;
  state: string;
  reportType: string;
  /** yyyy-MM-dd, bao gồm. */
  from: string;
  /** yyyy-MM-dd, không bao gồm (khớp `to` exclusive của backend). */
  to: string;
}

export const EMPTY_EXPORTS_FILTERS: ExportsFilterState = { search: "", state: "", reportType: "", from: "", to: "" };

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Đổi ngày `yyyy-MM-dd` (giờ Việt Nam, 00:00) sang Instant UTC mà QueryBinder chấp nhận. */
export function localDateToInstant(value: string): string | null {
  const match = DATE_ONLY.exec(value);
  if (!match) return null;
  const [, y, m, d] = match;
  const utc = Date.UTC(Number(y), Number(m) - 1, Number(d));
  const check = new Date(utc);
  if (check.getUTCFullYear() !== Number(y) || check.getUTCMonth() !== Number(m) - 1 || check.getUTCDate() !== Number(d)) {
    return null;
  }
  return new Date(utc - REPORT_TIMEZONE_OFFSET_HOURS * 3_600_000).toISOString();
}

/**
 * Query EX-002. Cursor chỉ gửi khi tải trang tiếp theo; phạm vi cursor gồm cả bộ lọc nên đổi bộ lọc phải bỏ cursor.
 * Khoảng ngày chỉ gửi khi đủ cả hai đầu và from < to (backend trả 400 nếu ngược).
 */
export function buildExportsParams(filters: ExportsFilterState, cursor?: string | null): Record<string, string | number> {
  const params: Record<string, string | number> = { pageSize: EXPORTS_PAGE_SIZE, sort: "-createdAt,id" };
  const search = filters.search.trim();
  if (search) params.search = search.slice(0, 100);
  if (filters.state) params.state = filters.state;
  if (filters.reportType) params.reportType = filters.reportType;
  const from = filters.from ? localDateToInstant(filters.from) : null;
  const to = filters.to ? localDateToInstant(filters.to) : null;
  if (from && to && from < to) {
    params.from = from;
    params.to = to;
  }
  if (cursor) params.cursor = cursor;
  return params;
}
