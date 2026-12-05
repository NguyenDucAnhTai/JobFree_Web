// Hàm thuần dựng query AN-0xx (AnalyticsRequest) và định dạng số liệu. Không import React/env để test bằng node:test.
import { localDateToInstant, REPORT_TIMEZONE_OFFSET_HOURS } from "../reports/reports.query.ts";

export const ANALYTICS_TIMEZONE = "Asia/Ho_Chi_Minh"; // backend chỉ chấp nhận đúng giá trị này.
export const ANALYTICS_MAX_RANGE_DAYS = 366;
/** Capability của mọi route AN-0xx (AnalyticsEndpoints.cs). */
export const ANALYTICS_CAPABILITY = "operations.dashboard.read";
export const ANALYTICS_DEFAULT_RANGE_DAYS = 14;

export interface AnalyticsRange {
  /** yyyy-MM-dd giờ Việt Nam, bao gồm. */
  from: string;
  /** yyyy-MM-dd giờ Việt Nam, không bao gồm (khớp `to` exclusive của backend). */
  to: string;
}

const DAY_MS = 86_400_000;

function vietnamToday(now: Date): string {
  return new Date(now.getTime() + REPORT_TIMEZONE_OFFSET_HOURS * 3_600_000).toISOString().slice(0, 10);
}

function addDays(dateOnly: string, days: number): string {
  return new Date(Date.parse(`${dateOnly}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Mặc định `days` ngày gần nhất, tính cả hôm nay (giờ Việt Nam). */
export function defaultAnalyticsRange(now: Date = new Date(), days = ANALYTICS_DEFAULT_RANGE_DAYS): AnalyticsRange {
  const tomorrow = addDays(vietnamToday(now), 1);
  return { from: addDays(tomorrow, -days), to: tomorrow };
}

export type AnalyticsRangeError = "invalid-date" | "start-not-before-end" | "range-too-long";

export function validateAnalyticsRange(range: AnalyticsRange): AnalyticsRangeError | null {
  const from = localDateToInstant(range.from);
  const to = localDateToInstant(range.to);
  if (!from || !to) return "invalid-date";
  const span = Date.parse(to) - Date.parse(from);
  if (span <= 0) return "start-not-before-end";
  if (span > ANALYTICS_MAX_RANGE_DAYS * DAY_MS) return "range-too-long";
  return null;
}

/** Query AnalyticsRequest; trả null khi khoảng ngày không hợp lệ để không gửi request chắc chắn bị 400. */
export function buildAnalyticsParams(range: AnalyticsRange): Record<string, string> | null {
  if (validateAnalyticsRange(range) !== null) return null;
  return {
    from: localDateToInstant(range.from) as string,
    to: localDateToInstant(range.to) as string,
    timezone: ANALYTICS_TIMEZONE,
  };
}

const integerFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
const decimalFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const percentFormatter = new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 1 });
const signedDecimalFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2, signDisplay: "exceptZero" });

const MISSING = "—";

export function formatCount(value: number | null | undefined): string {
  return value == null ? MISSING : integerFormatter.format(value);
}

export function formatDecimal(value: number | null | undefined): string {
  return value == null ? MISSING : decimalFormatter.format(value);
}

/** Tỉ lệ 0..1 → phần trăm. */
export function formatRate(value: number | null | undefined): string {
  return value == null ? MISSING : percentFormatter.format(value);
}

export function formatMinutes(value: number | null | undefined): string {
  return value == null ? MISSING : `${decimalFormatter.format(value)} phút`;
}

/** Trường `*Change`: hợp đồng chưa ghi đơn vị nên hiển thị nguyên giá trị có dấu, không tự nhân 100. */
export function formatChange(value: number | null | undefined): string | null {
  return value == null ? null : signedDecimalFormatter.format(value);
}

/** SourceTracker (Admin backend) trả chuỗi "none" khi chưa có nguồn nào; coi như không có watermark. */
export function toSourceWatermark(value: string | null | undefined): string | null {
  return value && value.toLowerCase() !== "none" ? value : null;
}

export type FreshnessState = "fresh" | "stale" | "partial" | "unknown";

export function toFreshnessState(value: string): FreshnessState {
  switch (value) {
    case "FRESH": return "fresh";
    case "STALE": return "stale";
    case "PARTIAL": return "partial";
    default: return "unknown";
  }
}
