import test from "node:test";
import assert from "node:assert/strict";
import { buildExportsParams, EMPTY_EXPORTS_FILTERS, localDateToInstant } from "./reports.query.ts";
import { exportsEnvelopeSchema, reportScheduleEnvelopeSchema, reportTypesEnvelopeSchema } from "./reports.schema.ts";
import { parseReportsResponse } from "./reports.parse.ts";
import { AdminApiError } from "../../../api/admin/adminApiClient.ts";

const meta = { traceId: "trace-1", generatedAt: "2026-12-04T03:00:00Z" };
const exportJob = {
  id: "8b1c2a8e-6f4b-4f5a-9a51-0c2b0c5d1e11",
  version: 1,
  createdAt: "2026-12-01T03:00:00Z",
  updatedAt: "2026-12-01T03:05:00Z",
  reportType: "orders_daily",
  format: "CSV",
  filters: {
    from: "2026-11-01T00:00:00+07:00",
    to: "2026-12-01T00:00:00+07:00",
    timezone: "Asia/Ho_Chi_Minh",
    regionId: null,
    serviceId: null,
    priorityTierId: null,
  },
  state: "READY",
  ownerId: "0d8f8a43-3f0a-4a8e-9d7c-1f2e3a4b5c6d",
  snapshotId: null,
  sourceWatermark: "wm-1",
  schemaVersion: "1",
  rowCount: 42,
  fileId: null,
  expiresAt: "2026-12-08T03:00:00Z",
  failureCode: null,
  progressPercent: 100,
};

test("localDateToInstant converts a Vietnam local midnight to UTC", () => {
  assert.equal(localDateToInstant("2026-12-01"), "2026-11-30T17:00:00.000Z");
  assert.equal(localDateToInstant("2026-02-30"), null);
  assert.equal(localDateToInstant("01/12/2026"), null);
});

test("buildExportsParams drops empty filters and sends the cursor only when paging", () => {
  assert.deepEqual(buildExportsParams(EMPTY_EXPORTS_FILTERS), { pageSize: 20, sort: "-createdAt,id" });
  const params = buildExportsParams({ search: "  abc ", state: "READY", reportType: "orders_daily", from: "2026-11-01", to: "2026-12-01" }, "c1");
  assert.deepEqual(params, {
    pageSize: 20,
    sort: "-createdAt,id",
    search: "abc",
    state: "READY",
    reportType: "orders_daily",
    from: "2026-10-31T17:00:00.000Z",
    to: "2026-11-30T17:00:00.000Z",
    cursor: "c1",
  });
});

test("buildExportsParams omits an incomplete or reversed date range", () => {
  assert.equal("from" in buildExportsParams({ ...EMPTY_EXPORTS_FILTERS, from: "2026-11-01" }), false);
  assert.equal("from" in buildExportsParams({ ...EMPTY_EXPORTS_FILTERS, from: "2026-12-01", to: "2026-11-01" }), false);
});

test("cursor envelope for EX-002 parses per contract", () => {
  const envelope = { data: [exportJob], meta, page: { nextCursor: null, hasMore: false, pageSize: 20 } };
  const parsed = parseReportsResponse(exportsEnvelopeSchema, envelope);
  assert.equal(parsed.data[0].rowCount, 42);
  assert.equal(parsed.page.hasMore, false);
});

test("contract drift is reported as invalid-response with the traceId, not silently accepted", () => {
  const drifted = { data: [{ ...exportJob, downloadUrl: "https://example.invalid/file" }], meta, page: { nextCursor: null, hasMore: false, pageSize: 20 } };
  assert.throws(() => parseReportsResponse(exportsEnvelopeSchema, drifted), (error) =>
    error instanceof AdminApiError && error.kind === "invalid-response" && error.traceId === "trace-1");
  assert.throws(() => parseReportsResponse(reportTypesEnvelopeSchema, { data: [{ id: "x" }], meta }), AdminApiError);
});

test("report schedule envelope parses nullable fields", () => {
  const schedule = {
    id: "5a1f0e2d-1c3b-4a5d-8e7f-9a0b1c2d3e4f",
    version: 2,
    createdAt: "2026-11-01T03:00:00Z",
    updatedAt: "2026-11-02T03:00:00Z",
    reportType: "orders_daily",
    format: "XLSX",
    timezone: "Asia/Ho_Chi_Minh",
    frequency: "DAILY",
    localTime: "09:00",
    weekday: null,
    dayOfMonth: null,
    delivery: "IN_APP",
    isActive: true,
    ownerId: "0d8f8a43-3f0a-4a8e-9d7c-1f2e3a4b5c6d",
    nextRunAt: null,
    reportWindow: { mode: "PREVIOUS_DAY", days: null, boundary: "LOCAL_MIDNIGHT" },
    filters: { regionIds: [], serviceIds: [], priorityTierIds: [] },
    registrySchemaVersion: "1",
  };
  assert.equal(parseReportsResponse(reportScheduleEnvelopeSchema, { data: schedule, meta }).data.localTime, "09:00");
});
