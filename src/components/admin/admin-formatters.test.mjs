import assert from "node:assert/strict";
import test from "node:test";
import {
  formatAdminDate,
  formatAdminDateTime,
  formatAdminMoney,
} from "./admin-formatters.ts";

test("formats VND using exact integer strings beyond JavaScript safe integer", () => {
  const result = formatAdminMoney({ amount: "9223372036854775807", currency: "VND" });
  assert.equal(result.kind, "value");
  assert.match(result.text, /9\.223\.372\.036\.854\.775\.807/);
  assert.match(result.text, /₫$/);
});

test("formats signed VND and distinguishes missing from malformed money", () => {
  const negative = formatAdminMoney({ amount: "-9223372036854775808", currency: "VND" });
  assert.equal(negative.kind, "value");
  assert.match(negative.text, /^-/);
  assert.equal(formatAdminMoney(null).kind, "missing");
  assert.equal(formatAdminMoney({ amount: "1e3", currency: "VND" }).kind, "invalid");
  assert.doesNotThrow(() => formatAdminMoney({ amount: "999999999999999999999999999", currency: "VND" }));
});

test("formats UTC timestamps in the approved Ho Chi Minh business timezone", () => {
  assert.equal(formatAdminDateTime("2026-12-02T17:30:00Z"), "03/12/2026 00:30");
  assert.equal(formatAdminDateTime("2026-12-03T00:30:00+07:00"), "03/12/2026 00:30");
});

test("keeps date-only values timezone-neutral and rejects invalid values", () => {
  assert.equal(formatAdminDate("2026-12-03"), "03/12/2026");
  assert.equal(formatAdminDate("2026-02-30"), "Ngày không hợp lệ");
  assert.equal(formatAdminDateTime("2026-12-03"), "Ngày giờ không hợp lệ");
  assert.equal(formatAdminDateTime(undefined), "—");
});
