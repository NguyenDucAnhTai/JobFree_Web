import assert from "node:assert/strict";
import test from "node:test";
import { canHideAdminColumn, getVisibleAdminColumns } from "./admin-column-visibility.ts";

const columns = [
  { id: "name", hideable: false },
  { id: "status", hideable: true },
  { id: "amount", hideable: true },
];

test("keeps required columns and ignores unknown visibility IDs", () => {
  assert.deepEqual(getVisibleAdminColumns(columns, ["ghost"]), [columns[0]]);
  assert.deepEqual(getVisibleAdminColumns(columns), columns);
  assert.equal(canHideAdminColumn(columns, ["status", "ghost"], "status"), true);
  assert.equal(canHideAdminColumn(columns, ["ghost"], "status"), false);
});

test("allows hiding the final optional column when a required column remains", () => {
  assert.equal(canHideAdminColumn(columns, ["status"], "status"), true);
  assert.deepEqual(getVisibleAdminColumns(columns, []), [columns[0]]);
});

test("retains one valid column when all columns are hideable and none are selected", () => {
  const optional = columns.slice(1);
  assert.deepEqual(getVisibleAdminColumns(optional, ["invalid"]), [optional[0]]);
});
