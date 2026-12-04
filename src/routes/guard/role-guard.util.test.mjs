import assert from "node:assert/strict";
import test from "node:test";
import { resolveRoleGuardAccess } from "./role-guard.util.ts";

const access = (overrides = {}) => resolveRoleGuardAccess({
  status: "authenticated",
  authorized: true,
  userRole: "ADMIN_SYSTEM",
  roles: ["ADMIN_SYSTEM"],
  capabilityRequired: true,
  capabilityAllowed: true,
  ...overrides,
});

test("allows Admin System and Staff portal roles when the verified capability is present", () => {
  assert.equal(access(), "allowed");
  assert.equal(access({ userRole: "CUSTOMER_SUPPORT", roles: ["CUSTOMER_SUPPORT"] }), "allowed");
});

test("rejects missing or revoked capabilities", () => {
  assert.equal(access({ capabilityAllowed: false }), "forbidden");
});

test("does not expose a protected route while authorization is being verified", () => {
  assert.equal(access({ status: "verifying-session", authorized: false }), "pending");
});

test("rejects unauthenticated and expired authorization contexts", () => {
  assert.equal(access({ status: "unauthenticated", authorized: false }), "unauthenticated");
  assert.equal(access({ authorized: false }), "unauthenticated");
});

test("keeps Admin Data out of the Identity Review portal", () => {
  assert.equal(access({ userRole: "ADMIN_DATA", roles: ["ADMIN_SYSTEM"] }), "wrong-portal");
});

test("does not require a capability for routes without a capability policy", () => {
  assert.equal(access({ capabilityRequired: false, capabilityAllowed: false }), "allowed");
});
