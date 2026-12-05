import test from "node:test";
import assert from "node:assert/strict";
import {
  countActiveExportsFilters,
  exportsDateRangeIssue,
  exportsQueryKey,
  exportStatePresentation,
  hasActiveExports,
  mergeExportPages,
  readExportDetailId,
  readExportsFilters,
  writeExportDetailId,
  writeExportsFilters,
} from "./exports.url.ts";
import { EMPTY_EXPORTS_FILTERS } from "../reports/reports.query.ts";

const ID = "4f1c2b6e-8d7a-4c3b-9e2f-1a2b3c4d5e6f";

test("readExportsFilters đọc bộ lọc hợp lệ từ URL và bỏ giá trị sai", () => {
  const params = new URLSearchParams("q=abc&state=RUNNING&reportType=jobs.daily&from=2026-12-01&to=2026-12-05");
  assert.deepEqual(readExportsFilters(params), { search: "abc", state: "RUNNING", reportType: "jobs.daily", from: "2026-12-01", to: "2026-12-05" });
  const bad = new URLSearchParams("state=DONE&reportType=a b&from=01/12/2026&to=x");
  assert.deepEqual(readExportsFilters(bad), EMPTY_EXPORTS_FILTERS);
  assert.equal(readExportsFilters(new URLSearchParams(`q=${"x".repeat(150)}`)).search.length, 100);
});

test("writeExportsFilters giữ param khác, bỏ param rỗng và cắt khoảng trắng tìm kiếm", () => {
  const current = new URLSearchParams(`export=${ID}&state=FAILED`);
  const next = writeExportsFilters(current, { ...EMPTY_EXPORTS_FILTERS, search: "  abc  ", reportType: "jobs.daily" });
  assert.equal(next.get("export"), ID);
  assert.equal(next.get("q"), "abc");
  assert.equal(next.get("reportType"), "jobs.daily");
  assert.equal(next.has("state"), false);
  assert.equal(current.get("state"), "FAILED", "không sửa đối tượng cũ");
});

test("id chi tiết chỉ nhận UUID", () => {
  assert.equal(readExportDetailId(new URLSearchParams(`export=${ID}`)), ID);
  assert.equal(readExportDetailId(new URLSearchParams("export=../x")), null);
  assert.equal(writeExportDetailId(new URLSearchParams(`export=${ID}&q=a`), null).toString(), "q=a");
});

test("khoảng ngày: thiếu một đầu hoặc ngược thì báo, đủ và đúng thì không", () => {
  assert.equal(exportsDateRangeIssue(EMPTY_EXPORTS_FILTERS), null);
  assert.equal(exportsDateRangeIssue({ ...EMPTY_EXPORTS_FILTERS, from: "2026-12-01" }), "incomplete");
  assert.equal(exportsDateRangeIssue({ ...EMPTY_EXPORTS_FILTERS, from: "2026-12-05", to: "2026-12-01" }), "invalid");
  assert.equal(exportsDateRangeIssue({ ...EMPTY_EXPORTS_FILTERS, from: "2026-12-01", to: "2026-12-05" }), null);
});

test("đếm bộ lọc và khóa tải dữ liệu", () => {
  assert.equal(countActiveExportsFilters(EMPTY_EXPORTS_FILTERS), 0);
  assert.equal(countActiveExportsFilters({ ...EMPTY_EXPORTS_FILTERS, search: " a ", from: "2026-12-01", to: "2026-12-02" }), 2);
  assert.equal(exportsQueryKey({ ...EMPTY_EXPORTS_FILTERS, search: " a " }), exportsQueryKey({ ...EMPTY_EXPORTS_FILTERS, search: "a" }));
  assert.notEqual(exportsQueryKey({ ...EMPTY_EXPORTS_FILTERS, state: "READY" }), exportsQueryKey(EMPTY_EXPORTS_FILTERS));
});

test("trạng thái: nhãn tiếng Việt, giá trị lạ giữ nguyên với tone unknown, chỉ QUEUED/RUNNING làm mới", () => {
  assert.deepEqual(exportStatePresentation("READY"), { label: "Sẵn sàng", tone: "success" });
  assert.deepEqual(exportStatePresentation("COMPLETED"), { label: "COMPLETED", tone: "unknown" });
  assert.equal(hasActiveExports([{ state: "READY" }, { state: "QUEUED" }]), true);
  assert.equal(hasActiveExports([{ state: "READY" }, { state: "FAILED" }]), false);
});

test("mergeExportPages bỏ bản ghi trùng id, trang đầu được ưu tiên", () => {
  const merged = mergeExportPages([{ id: "a", v: 2 }, { id: "b", v: 1 }], [{ id: "b", v: 0 }, { id: "c", v: 1 }]);
  assert.deepEqual(merged.map((item) => `${item.id}${item.v}`), ["a2", "b1", "c1"]);
});

test("mergeExportPages bỏ cả bản ghi trùng giữa các trang nối thêm", () => {
  const merged = mergeExportPages([{ id: "a", v: 1 }], [{ id: "c", v: 1 }, { id: "d", v: 1 }, { id: "c", v: 2 }]);
  assert.deepEqual(merged.map((item) => `${item.id}${item.v}`), ["a1", "c1", "d1"]);
});
