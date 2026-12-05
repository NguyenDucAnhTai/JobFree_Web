import { adminApi } from "../../../api/admin/adminApi.config.ts";
import { parseReportsResponse } from "../reports/reports.parse.ts";
import { buildAnalyticsParams, type AnalyticsRange } from "./analytics.query.ts";
import { analyticsReports, type AnalyticsData, type AnalyticsReportKey } from "./analytics.schema.ts";

// Chỉ các route GET đã cài ở backend (AnalyticsEndpoints.cs, capability operations.dashboard.read).
// Các báo cáo Finance (AN-002, AN-012, AN-013, AN-014, AN-017) không nối ở đây: quản lý riêng.
export const analyticsService = {
  async get<K extends AnalyticsReportKey>(report: K, range: AnalyticsRange, signal: AbortSignal): Promise<AnalyticsData<K>> {
    const params = buildAnalyticsParams(range);
    if (!params) throw new Error("Invalid analytics range; validate before calling the API.");
    const definition = analyticsReports[report];
    const raw = await adminApi.request<unknown>("GET", definition.path, { params, signal });
    return parseReportsResponse(definition.envelope, raw).data as AnalyticsData<K>;
  },
};
