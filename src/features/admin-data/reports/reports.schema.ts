import { z } from "zod";

// Hợp đồng: docs/API-CONTRACT_v2.md (repo Admin backend, nhánh develop) — EX-001, EX-002, EX-004, EX-007, EX-008.
// Backend: src/JobFreeAdmin.Application/Dtos/ExportDtos/**. Enum giữ dạng chuỗi để giá trị lạ vẫn hiển thị (tone "unknown")
// thay vì làm hỏng cả danh sách; các trường còn lại kiểm tra chặt (.strict()) để phát hiện lệch hợp đồng.

const instant = z.string().datetime({ offset: true });
const uuid = z.string().uuid();

const metaSchema = z.object({
  traceId: z.string(),
  generatedAt: instant,
}).strict();

const cursorPageSchema = z.object({
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  pageSize: z.number().int().positive(),
}).strict();

export const reportTypeSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  allowedFormats: z.array(z.string()),
  maxRangeDays: z.number().int(),
  sensitivity: z.string(),
  schemaVersion: z.string(),
  requiredCapability: z.string(),
}).strict();

export const reportFiltersSchema = z.object({
  from: instant,
  to: instant,
  timezone: z.string(),
  regionId: uuid.nullable().optional(),
  serviceId: uuid.nullable().optional(),
  priorityTierId: uuid.nullable().optional(),
}).strict();

export const exportJobSchema = z.object({
  id: uuid,
  version: z.number().int(),
  createdAt: instant,
  updatedAt: instant,
  reportType: z.string(),
  format: z.string(),
  filters: reportFiltersSchema,
  state: z.string(),
  ownerId: uuid,
  snapshotId: uuid.nullable(),
  sourceWatermark: z.string(),
  schemaVersion: z.string(),
  rowCount: z.number().int().nullable(),
  fileId: uuid.nullable(),
  expiresAt: instant.nullable(),
  failureCode: z.string().nullable(),
  progressPercent: z.number().int().min(0).max(100),
}).strict();

export const scheduleWindowSchema = z.object({
  mode: z.string(),
  days: z.number().int().nullable(),
  boundary: z.string(),
}).strict();

export const scheduleScopeSchema = z.object({
  regionIds: z.array(uuid),
  serviceIds: z.array(uuid),
  priorityTierIds: z.array(uuid),
}).strict();

export const reportScheduleSchema = z.object({
  id: uuid,
  version: z.number().int(),
  createdAt: instant,
  updatedAt: instant,
  reportType: z.string(),
  format: z.string(),
  timezone: z.string(),
  frequency: z.string(),
  localTime: z.string(),
  weekday: z.number().int().nullable(),
  dayOfMonth: z.number().int().nullable(),
  delivery: z.string(),
  isActive: z.boolean(),
  ownerId: uuid,
  nextRunAt: instant.nullable(),
  reportWindow: scheduleWindowSchema,
  filters: scheduleScopeSchema,
  registrySchemaVersion: z.string(),
}).strict();

const listEnvelope = <T extends z.ZodTypeAny>(item: T) => z.object({ data: z.array(item), meta: metaSchema }).strict();
const cursorEnvelope = <T extends z.ZodTypeAny>(item: T) => z.object({ data: z.array(item), meta: metaSchema, page: cursorPageSchema }).strict();
const singleEnvelope = <T extends z.ZodTypeAny>(item: T) => z.object({ data: item, meta: metaSchema }).strict();

export const reportTypesEnvelopeSchema = listEnvelope(reportTypeSchema);
export const exportsEnvelopeSchema = cursorEnvelope(exportJobSchema);
export const exportEnvelopeSchema = singleEnvelope(exportJobSchema);
export const reportSchedulesEnvelopeSchema = listEnvelope(reportScheduleSchema);
export const reportScheduleEnvelopeSchema = singleEnvelope(reportScheduleSchema);

export type ReportType = z.infer<typeof reportTypeSchema>;
export type ExportJob = z.infer<typeof exportJobSchema>;
export type ReportSchedule = z.infer<typeof reportScheduleSchema>;
export type ExportsEnvelope = z.infer<typeof exportsEnvelopeSchema>;
