import { z } from "zod";
import { MoneyDtoSchema } from "../../../api/admin/adminApi.types.ts";

// Hợp đồng: docs/API-CONTRACT_v2.md (repo Admin backend, nhánh develop) — AN-001, AN-003…AN-011.
// Backend: src/JobFreeAdmin.Application/Dtos/AnalyticsDtos/**, mapper AnalyticsMappers/*.
// Mọi trường viewData đều nullable: null = chưa biết/chưa có, không hiển thị thành 0.
// Tỉ lệ (`*Rate`, `*Pct` dùng TryRate) nằm trong 0..1; trường `*Change` là số thập phân chưa rõ đơn vị
// (xem BE_FE_ALIGNMENT ALIGN-AN-003) nên hiển thị nguyên giá trị.

const instant = z.string().min(1);
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const uuid = z.string().uuid();
const money = MoneyDtoSchema.nullable();
const int = z.number().int().nullable();
const num = z.number().nullable();
const rate = z.number().min(0).max(1).nullable();
const text = z.string().nullable();

const metaSchema = z.object({ traceId: z.string(), generatedAt: instant }).strict();

export const FRESHNESS_VALUES = ["FRESH", "STALE", "PARTIAL", "UNKNOWN"] as const;

export const analyticsFreshnessSchema = z.object({
  computedAt: instant,
  sourceWatermark: z.string(),
  freshness: z.string(),
  partialSources: z.array(z.string()),
  metricVersion: z.string(),
}).strict();

export const analyticsFiltersSchema = z.object({
  from: instant,
  to: instant,
  timezone: z.string(),
  regionId: uuid.nullable().optional(),
  serviceId: uuid.nullable().optional(),
  priorityTierId: uuid.nullable().optional(),
}).strict();

const metricSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string().nullable(),
  unit: z.string(),
  comparisonValue: z.string().nullable(),
  changeRatio: z.number().nullable(),
  numerator: z.number().int().nullable(),
  denominator: z.number().int().nullable(),
  definitionVersion: z.string(),
}).strict();

const seriesPointSchema = z.object({
  bucketStart: instant,
  bucketEnd: instant,
  metricKey: z.string(),
  value: z.string().nullable(),
}).strict();

const analyticsRowSchema = z.object({
  dimensionId: uuid.nullable(),
  dimensionKey: z.string(),
  label: z.string(),
  metrics: z.array(metricSchema),
  drillResource: z.string().nullable(),
  drillId: uuid.nullable(),
}).strict();

function envelope<T extends z.ZodTypeAny>(viewData: T) {
  return z.object({
    data: z.object({
      filters: analyticsFiltersSchema,
      freshness: analyticsFreshnessSchema,
      metrics: z.array(metricSchema),
      series: z.array(seriesPointSchema),
      rows: z.array(analyticsRowSchema),
      viewData,
    }).strict(),
    meta: metaSchema,
  }).strict();
}

// AN-001 — Tổng quan dữ liệu
export const overviewViewDataSchema = z.object({
  kpis: z.object({
    gmvToday: money, gmvChangeVs14dAverage: num, netRevenue14d: money, revenueChange: num,
    jobs14d: int, completedJobs14d: int, jobsChange: num, activeEmployers: int, employerChange: num, activeWorkers: int,
  }).strict(),
  series: z.array(z.object({ date: dateOnly.nullable(), gmv: money, netRevenue: money }).strict()),
  serviceShare: z.array(z.object({ serviceId: uuid.nullable(), serviceName: text, sharePct: rate, gmv: money }).strict()),
  health: z.object({
    completionRate: rate, completionChange: num, cancellationRate: rate, cancellationChange: num,
    disputeRate: rate, disputeChange: num, workerNps: num, workerNpsChange: num, employerNps: num, employerNpsChange: num,
  }).strict(),
  districts: z.array(z.object({ regionId: uuid.nullable(), name: text, jobsPerWeek: int }).strict()),
}).strict();

// AN-003 — Job Analytics
export const jobsViewDataSchema = z.object({
  kpis: z.object({
    jobsCreated7d: int, jobsChange: num, completionRate: rate, completionChange: num,
    meanMatchMinutes: num, matchChange: num, meanJobValue: money, valueChange: num,
  }).strict(),
  rows: z.array(z.object({
    regionId: uuid.nullable(), regionName: text, jobsTotal: int, jobsCompleted: int, jobsCancelled: int, gmv: money, meanMatchMinutes: num,
  }).strict()),
}).strict();

// AN-004 — Worker Analytics
export const workersViewDataSchema = z.object({
  kpis: z.object({
    activeVerifiedWorkers: int, activeChange: num, onboardedWorkers7d: int, onboardingChange: num,
    meanWeeklyEarnings: money, earningsChange: num, offerAcceptanceRate: rate, acceptanceChange: num,
  }).strict(),
  rows: z.array(z.object({
    workerPseudonym: text, completedJobs30d: int, paidOutEarnings: money, ratingAverage: num, onTimeRate: rate,
  }).strict()),
}).strict();

// AN-005 — Employer Analytics
export const employersViewDataSchema = z.object({
  kpis: z.object({
    activeEmployers: int, activeChange: num, newEmployers7d: int, newChange: num,
    meanMonthlySpend: money, spendChange: num, repeatBookingRate: rate, repeatChange: num,
  }).strict(),
  rows: z.array(z.object({
    employerPseudonym: text, jobs30d: int, spend30d: money, meanJobValue: money, primaryRegion: text,
  }).strict()),
}).strict();

// AN-006 — Retention
export const retentionViewDataSchema = z.object({
  kpis: z.object({
    d7Retention: rate, d7Change: num, d30Retention: rate, d30Change: num,
    d90Retention: rate, d90Change: num, churn30d: rate, churnChange: num,
  }).strict(),
  rows: z.array(z.object({
    cohortStart: dateOnly.nullable(), cohortEnd: dateOnly.nullable(), cohortSize: int,
    w1: rate, w2: rate, w3: rate, w4: rate, w5: rate, w6: rate, w7: rate, w8: rate,
  }).strict()),
}).strict();

// AN-007 — Cung & cầu
export const supplyDemandViewDataSchema = z.object({
  kpis: z.object({
    demandIndex: num, demandChange: num, supplyIndex: num, supplyChange: num,
    shortageRegionCount: int, shortageRegionNames: text, surplusRegionCount: int, surplusRegionNames: text,
  }).strict(),
  rows: z.array(z.object({
    regionId: uuid.nullable(), regionName: text, demandJobsPerDay: int, eligibleAvailableWorkers: int, gap: num, marketState: text,
  }).strict()),
}).strict();

// AN-008 — Dịch vụ
export const servicesViewDataSchema = z.object({
  kpis: z.object({
    activeServiceCount: int, bookings7d: int, bookingChange: num, topServiceGmv: money, topGmvChange: num,
    sameServiceRepeatRate: rate, repeatChange: num,
  }).strict(),
  rows: z.array(z.object({
    serviceId: uuid.nullable(), serviceVersionId: uuid.nullable(), serviceName: text, industryGroup: text,
    bookings30d: int, gmv30d: money, ratingAverage: num, growthPct: num,
  }).strict()),
}).strict();

// AN-009 — Phí gấp
export const urgentFeesViewDataSchema = z.object({
  kpis: z.object({
    priorityBookings7d: int, adoptionPct: rate, bookingChange: num, priorityFeeRevenue: money, revenueChange: num,
    priorityMatchRate: rate, normalMatchRate: rate, meanPriorityMatchMinutes: num, matchSpeedDeltaMinutes: num,
  }).strict(),
  packages: z.array(z.object({
    packageVersionId: uuid.nullable(), name: text, fee: money, bookings7d: int, matchRate: rate,
    meanMatchMinutes: num, recognizedFeeRevenue: money,
  }).strict()),
}).strict();

// AN-010 — Khu vực
export const areasViewDataSchema = z.object({
  kpis: z.object({
    activeRegionCount: int, topRegionGmv: money, topRegionGrowth: num, meanJobsPerRegion: int, meanJobsChange: num,
    workerCoveragePct: rate, coverageChange: num,
  }).strict(),
  rows: z.array(z.object({
    regionId: uuid.nullable(), regionName: text, jobs30d: int, gmv30d: money, activeWorkers: int, activeEmployers: int, fillRate: rate,
  }).strict()),
}).strict();

// AN-011 — Hủy & tranh chấp
export const disputesViewDataSchema = z.object({
  kpis: z.object({
    cancellationRate: rate, cancellationChange: num, disputeRate: rate, disputeChange: num,
    refundPaid7d: money, refundChange: num, meanResolutionDays: num, resolutionChangeDays: num,
  }).strict(),
  rows: z.array(z.object({
    jobId: uuid.nullable(), employerDisplay: text, reason: text, claimedAmount: money,
    disputeDisplayState: text, createdDate: dateOnly.nullable(),
  }).strict()),
}).strict();

export const analyticsReports = {
  overview: { code: "AN-001", path: "analytics/overview", envelope: envelope(overviewViewDataSchema) },
  jobs: { code: "AN-003", path: "analytics/jobs", envelope: envelope(jobsViewDataSchema) },
  workers: { code: "AN-004", path: "analytics/workers", envelope: envelope(workersViewDataSchema) },
  employers: { code: "AN-005", path: "analytics/employers", envelope: envelope(employersViewDataSchema) },
  retention: { code: "AN-006", path: "analytics/retention", envelope: envelope(retentionViewDataSchema) },
  supplyDemand: { code: "AN-007", path: "analytics/supply-demand", envelope: envelope(supplyDemandViewDataSchema) },
  services: { code: "AN-008", path: "analytics/services", envelope: envelope(servicesViewDataSchema) },
  urgentFees: { code: "AN-009", path: "analytics/urgent-fees", envelope: envelope(urgentFeesViewDataSchema) },
  areas: { code: "AN-010", path: "analytics/areas", envelope: envelope(areasViewDataSchema) },
  disputes: { code: "AN-011", path: "analytics/disputes", envelope: envelope(disputesViewDataSchema) },
} as const;

export type AnalyticsReportKey = keyof typeof analyticsReports;
export type AnalyticsEnvelope<K extends AnalyticsReportKey> = z.infer<(typeof analyticsReports)[K]["envelope"]>;
export type AnalyticsData<K extends AnalyticsReportKey> = AnalyticsEnvelope<K>["data"];
export type AnalyticsFreshness = z.infer<typeof analyticsFreshnessSchema>;

export type OverviewViewData = z.infer<typeof overviewViewDataSchema>;
export type JobsViewData = z.infer<typeof jobsViewDataSchema>;
export type WorkersViewData = z.infer<typeof workersViewDataSchema>;
export type EmployersViewData = z.infer<typeof employersViewDataSchema>;
export type RetentionViewData = z.infer<typeof retentionViewDataSchema>;
export type SupplyDemandViewData = z.infer<typeof supplyDemandViewDataSchema>;
export type ServicesViewData = z.infer<typeof servicesViewDataSchema>;
export type UrgentFeesViewData = z.infer<typeof urgentFeesViewDataSchema>;
export type AreasViewData = z.infer<typeof areasViewDataSchema>;
export type DisputesViewData = z.infer<typeof disputesViewDataSchema>;
