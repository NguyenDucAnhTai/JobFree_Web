import test from "node:test";
import assert from "node:assert/strict";
import {
  readReportsUrlState,
  withReportSchedule,
  withReportsTab,
} from "./reportSchedules.url.ts";

test("report URL defaults to report types and ignores an unknown tab", () => {
  assert.deepEqual(readReportsUrlState(new URLSearchParams()), { tab: "types", scheduleId: null });
  assert.deepEqual(readReportsUrlState(new URLSearchParams("tab=unknown")), { tab: "types", scheduleId: null });
});

const ID = "4f1c2b6e-8d7a-4c3b-9e2f-1a2b3c4d5e6f";

test("a schedule deep link selects schedules and keeps only a UUID", () => {
  assert.deepEqual(readReportsUrlState(new URLSearchParams(`tab=types&scheduleId=${ID}`)), {
    tab: "schedules",
    scheduleId: ID,
  });
  assert.deepEqual(readReportsUrlState(new URLSearchParams("scheduleId=../x")), { tab: "types", scheduleId: null });
});

test("changing tabs preserves unrelated search state and closes schedule detail", () => {
  const next = withReportsTab(new URLSearchParams("tab=schedules&scheduleId=schedule-1&keep=1"), "types");
  assert.equal(next.get("tab"), "types");
  assert.equal(next.has("scheduleId"), false);
  assert.equal(next.get("keep"), "1");
});

test("opening and closing schedule detail updates only report-owned params", () => {
  const opened = withReportSchedule(new URLSearchParams("keep=1"), "schedule-1");
  assert.equal(opened.toString(), "keep=1&tab=schedules&scheduleId=schedule-1");
  const closed = withReportSchedule(opened, null);
  assert.equal(closed.toString(), "keep=1&tab=schedules");
});
