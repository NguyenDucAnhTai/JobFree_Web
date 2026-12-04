import assert from "node:assert/strict";
import test from "node:test";
import { filterInternalMenuItems } from "./internal-menu.model.ts";

const items = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Xác minh danh tính", to: "/identity-reviews", requiredCapability: "verification.review" },
];

test("shows capability navigation only when the current authorization allows it", () => {
  assert.deepEqual(filterInternalMenuItems(items, (capability) => capability === "verification.review"), items);
  assert.deepEqual(filterInternalMenuItems(items, () => false), [items[0]]);
});

