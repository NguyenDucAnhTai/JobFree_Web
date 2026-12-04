import assert from "node:assert/strict";
import test from "node:test";
import { getAdminTabNavigationIndex, getAdminTabStopIndex, resolveAdminTabSelection } from "./admin-tabs.ts";

const tabs = [
  { value: "overview" },
  { value: "disabled", disabled: true },
  { value: "details" },
];

test("does not invent selection for invalid or disabled controlled values", () => {
  assert.equal(resolveAdminTabSelection(tabs, "missing"), -1);
  assert.equal(resolveAdminTabSelection(tabs, "disabled"), -1);
  assert.equal(getAdminTabStopIndex(tabs, -1), 0);
  assert.equal(resolveAdminTabSelection([{ value: "off", disabled: true }], "off"), -1);
});

test("supports wrapping arrows and Home/End while skipping disabled tabs", () => {
  assert.equal(getAdminTabNavigationIndex(tabs, 0, "ArrowRight"), 2);
  assert.equal(getAdminTabNavigationIndex(tabs, 2, "ArrowRight"), 0);
  assert.equal(getAdminTabNavigationIndex(tabs, 0, "ArrowLeft"), 2);
  assert.equal(getAdminTabNavigationIndex(tabs, 2, "Home"), 0);
  assert.equal(getAdminTabNavigationIndex(tabs, 0, "End"), 2);
});

test("returns no selection for empty or all-disabled navigation", () => {
  assert.equal(getAdminTabNavigationIndex([], 0, "Home"), -1);
  assert.equal(getAdminTabNavigationIndex([{ value: "x", disabled: true }], 0, "ArrowRight"), -1);
});
