import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Admin System and Staff routes reuse one Identity Review feature module; Admin Data has no route", async () => {
  const adminSystem = await readFile(new URL("./admin-system/AdminSystem.route.tsx", import.meta.url), "utf8");
  const staff = await readFile(new URL("./customer-support/CustomerSupport.route.tsx", import.meta.url), "utf8");
  const adminData = await readFile(new URL("./admin-data/AdminData.route.tsx", import.meta.url), "utf8");
  const featureImport = 'import("../../pages/admin-system/identity-review/IdentityReview.page")';
  const staffImport = 'import("../../pages/customer-support/identity-review/IdentityReview.page")';

  assert.ok(adminSystem.includes(featureImport));
  assert.ok(staff.includes(staffImport));
  assert.equal(adminData.includes("identity-reviews"), false);
});
