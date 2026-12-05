import { adminApi } from "../../../api/admin/adminApi.config.ts";
import { parseReportsResponse } from "./reports.parse.ts";
import { buildExportsParams, type ExportsFilterState } from "./reports.query.ts";
import {
  exportEnvelopeSchema,
  exportsEnvelopeSchema,
  reportScheduleEnvelopeSchema,
  reportSchedulesEnvelopeSchema,
  reportTypesEnvelopeSchema,
  type ExportJob,
  type ExportsEnvelope,
  type ReportSchedule,
  type ReportType,
} from "./reports.schema.ts";

// Chỉ các route GET đã cài ở backend (ExportEndpoints.cs, capability analytics_export.governed).
export const reportsService = {
  /** EX-001 — danh sách loại báo cáo trong registry, không phân trang. */
  async listReportTypes(signal: AbortSignal): Promise<readonly ReportType[]> {
    const raw = await adminApi.request<unknown>("GET", "report-types", { params: { sort: "name,id" }, signal });
    return parseReportsResponse(reportTypesEnvelopeSchema, raw).data;
  },

  /** EX-002 — lịch sử export của chính người gọi, phân trang cursor. */
  async listExports(filters: ExportsFilterState, cursor: string | null, signal: AbortSignal): Promise<ExportsEnvelope> {
    const raw = await adminApi.request<unknown>("GET", "exports", { params: buildExportsParams(filters, cursor), signal });
    return parseReportsResponse(exportsEnvelopeSchema, raw);
  },

  /** EX-004 — chi tiết một export; 404 khi không có hoặc ngoài phạm vi. */
  async getExport(exportId: string, signal: AbortSignal): Promise<ExportJob> {
    const raw = await adminApi.request<unknown>("GET", `exports/${encodeURIComponent(exportId)}`, { signal });
    return parseReportsResponse(exportEnvelopeSchema, raw).data;
  },

  /** EX-007 — danh sách lịch báo cáo, không phân trang. */
  async listReportSchedules(signal: AbortSignal): Promise<readonly ReportSchedule[]> {
    const raw = await adminApi.request<unknown>("GET", "report-schedules", { params: { sort: "-createdAt,id" }, signal });
    return parseReportsResponse(reportSchedulesEnvelopeSchema, raw).data;
  },

  /** EX-008 — chi tiết một lịch báo cáo. */
  async getReportSchedule(reportScheduleId: string, signal: AbortSignal): Promise<ReportSchedule> {
    const raw = await adminApi.request<unknown>("GET", `report-schedules/${encodeURIComponent(reportScheduleId)}`, { signal });
    return parseReportsResponse(reportScheduleEnvelopeSchema, raw).data;
  },
};
