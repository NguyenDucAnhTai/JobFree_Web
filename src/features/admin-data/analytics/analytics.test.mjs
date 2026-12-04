import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAnalyticsParams,
  defaultAnalyticsRange,
  formatChange,
  formatCount,
  formatRate,
  toFreshnessState,
  toSourceWatermark,
  validateAnalyticsRange,
} from "./analytics.query.ts";
import { analyticsReports } from "./analytics.schema.ts";
import { formatMoney, moneyToNumber, show } from "./analytics.format.ts";
import { parseReportsResponse } from "../reports/reports.parse.ts";
import { AdminApiError } from "../../../api/admin/adminApiClient.ts";

const meta = { traceId: "trace-1", generatedAt: "2026-12-04T03:00:00Z" };

// Phản hồi thật khi client backend chưa có handler (REQ-CB-039): UNKNOWN, KPI null, mảng rỗng.
function unknownEnvelope(viewData) {
  return {
    data: {
      filters: { from: "2026-11-20T17:00:00Z", to: "2026-12-04T17:00:00Z", timezone: "Asia/Ho_Chi_Minh", regionId: null, serviceId: null, priorityTierId: null },
      freshness: {
        computedAt: "2026-12-04T03:00:00Z",
        sourceWatermark: "",
        freshness: "UNKNOWN",
        partialSources: ["jobfree.admin_query.analytics.v1"],
        metricVersion: "v1",
      },
      metrics: [],
      series: [],
      rows: [],
      viewData,
    },
    meta,
  };
}

const nullOverview = {
  kpis: {
    gmvToday: null, gmvChangeVs14dAverage: null, netRevenue14d: null, revenueChange: null,
    jobs14d: null, completedJobs14d: null, jobsChange: null, activeEmployers: null, employerChange: null, activeWorkers: null,
  },
  series: [],
  serviceShare: [],
  health: {
    completionRate: null, completionChange: null, cancellationRate: null, cancellationChange: null,
    disputeRate: null, disputeChange: null, workerNps: null, workerNpsChange: null, employerNps: null, employerNpsChange: null,
  },
  districts: [],
};

test("defaultAnalyticsRange lấy 14 ngày gần nhất tính cả hôm nay theo giờ Việt Nam", () => {
  // 2026-12-04T18:00Z = 2026-12-05 01:00 giờ VN.
  assert.deepEqual(defaultAnalyticsRange(new Date("2026-12-04T18:00:00Z")), { from: "2026-11-22", to: "2026-12-06" });
  assert.deepEqual(defaultAnalyticsRange(new Date("2026-12-04T03:00:00Z"), 1), { from: "2026-12-04", to: "2026-12-05" });
});

test("validateAnalyticsRange chặn ngày sai, ngược và quá 366 ngày", () => {
  assert.equal(validateAnalyticsRange({ from: "2026-12-01", to: "2026-12-04" }), null);
  assert.equal(validateAnalyticsRange({ from: "", to: "2026-12-04" }), "invalid-date");
  assert.equal(validateAnalyticsRange({ from: "2026-12-04", to: "2026-12-04" }), "start-not-before-end");
  assert.equal(validateAnalyticsRange({ from: "2025-01-01", to: "2026-01-03" }), "range-too-long");
  assert.equal(validateAnalyticsRange({ from: "2025-01-01", to: "2026-01-02" }), null);
});

test("buildAnalyticsParams đổi ngày VN sang instant UTC và gắn timezone cố định", () => {
  assert.deepEqual(buildAnalyticsParams({ from: "2026-12-01", to: "2026-12-04" }), {
    from: "2026-11-30T17:00:00.000Z",
    to: "2026-12-03T17:00:00.000Z",
    timezone: "Asia/Ho_Chi_Minh",
  });
  assert.equal(buildAnalyticsParams({ from: "2026-12-04", to: "2026-12-01" }), null);
});

test("formatter hiển thị null thành gạch, không thành 0", () => {
  assert.equal(formatCount(null), "—");
  assert.equal(formatRate(null), "—");
  assert.equal(formatChange(null), null);
  assert.equal(formatCount(1234), "1.234");
  assert.match(formatRate(0.125), /12,5\s?%/);
  assert.equal(formatChange(0.1), "+0,1");
  assert.equal(formatChange(-20), "-20");
});

test("helper định dạng giữ null cho KPI và biểu đồ", () => {
  assert.equal(show(null, formatCount), null);
  assert.equal(show(0, formatCount), "0");
  assert.equal(moneyToNumber(null), null);
  assert.equal(moneyToNumber({ amount: "1500000", currency: "VND" }), 1500000);
  assert.equal(formatMoney(null), "—");
  assert.match(formatMoney({ amount: "1500000", currency: "VND" }), /1\.500\.000/);
});

test("toFreshnessState ánh xạ giá trị lạ về unknown", () => {
  assert.equal(toFreshnessState("FRESH"), "fresh");
  assert.equal(toFreshnessState("PARTIAL"), "partial");
  assert.equal(toFreshnessState("SOMETHING"), "unknown");
});

test("toSourceWatermark coi chuỗi 'none' và rỗng của backend là không có watermark", () => {
  assert.equal(toSourceWatermark("none"), null);
  assert.equal(toSourceWatermark(""), null);
  assert.equal(toSourceWatermark("2026-12-04T03:00:00Z"), "2026-12-04T03:00:00Z");
});

test("parse được phản hồi UNKNOWN rỗng của AN-001", () => {
  const parsed = parseReportsResponse(analyticsReports.overview.envelope, unknownEnvelope(nullOverview));
  assert.equal(parsed.data.freshness.freshness, "UNKNOWN");
  assert.equal(parsed.data.viewData.kpis.gmvToday, null);
});

test("parse AN-001 có số liệu: tiền VND và tỉ lệ 0..1", () => {
  const viewData = structuredClone(nullOverview);
  viewData.kpis.gmvToday = { amount: "1500000", currency: "VND" };
  viewData.health.completionRate = 0.9;
  viewData.serviceShare = [{ serviceId: null, serviceName: "Dọn nhà", sharePct: 0.4, gmv: { amount: "100", currency: "VND" } }];
  const parsed = parseReportsResponse(analyticsReports.overview.envelope, unknownEnvelope(viewData));
  assert.equal(parsed.data.viewData.serviceShare[0].sharePct, 0.4);
});

test("sai hình dạng thì ném invalid-response", () => {
  const bad = unknownEnvelope({ ...nullOverview, extra: 1 });
  assert.throws(
    () => parseReportsResponse(analyticsReports.overview.envelope, bad),
    (error) => error instanceof AdminApiError && error.kind === "invalid-response",
  );
  const badRate = structuredClone(nullOverview);
  badRate.health.completionRate = 90;
  assert.throws(() => parseReportsResponse(analyticsReports.overview.envelope, unknownEnvelope(badRate)), AdminApiError);
});

test("mỗi báo cáo trong phạm vi parse được viewData rỗng của nó", () => {
  const empties = {
    jobs: { kpis: { jobsCreated7d: null, jobsChange: null, completionRate: null, completionChange: null, meanMatchMinutes: null, matchChange: null, meanJobValue: null, valueChange: null }, rows: [] },
    urgentFees: { kpis: { priorityBookings7d: null, adoptionPct: null, bookingChange: null, priorityFeeRevenue: null, revenueChange: null, priorityMatchRate: null, normalMatchRate: null, meanPriorityMatchMinutes: null, matchSpeedDeltaMinutes: null }, packages: [] },
  };
  for (const [key, viewData] of Object.entries(empties)) {
    assert.doesNotThrow(() => parseReportsResponse(analyticsReports[key].envelope, unknownEnvelope(viewData)), key);
  }
  assert.deepEqual(Object.values(analyticsReports).map((r) => r.code), [
    "AN-001", "AN-003", "AN-004", "AN-005", "AN-006", "AN-007", "AN-008", "AN-009", "AN-010", "AN-011",
  ]);
});
