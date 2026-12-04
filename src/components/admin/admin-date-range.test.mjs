import test from "node:test";
import assert from "node:assert/strict";
import { validateAdminDateRange } from "./admin-date-range.ts";

test("accepts a valid inclusive-start/exclusive-end date-only range", () => {
  assert.equal(validateAdminDateRange("2026-02-28", "2026-03-01"), null);
});

test("rejects invalid dates and ranges without a positive interval", () => {
  assert.equal(validateAdminDateRange("2026-02-29", "2026-03-01"), "invalid-date");
  assert.equal(validateAdminDateRange("2026-03-01", "2026-03-01"), "start-not-before-end");
  assert.equal(validateAdminDateRange("2026-03-02", "2026-03-01"), "start-not-before-end");
});
