import assert from "node:assert/strict";
import test from "node:test";
import { classifyAdminSignInFailure, AdminAuthFailure } from "./admin-auth.service.ts";

test("classifies only Supabase invalid_credentials as an invalid password", () => {
  assert.equal(classifyAdminSignInFailure({ code: "invalid_credentials", status: 400 }), "invalid-credentials");
  assert.equal(classifyAdminSignInFailure({ code: "user_banned", status: 400 }), "login-rejected");
  assert.equal(classifyAdminSignInFailure({ code: "unexpected", status: 429 }), "login-rejected");
  assert.equal(classifyAdminSignInFailure({ status: 503 }), "service-unavailable");
  assert.equal(classifyAdminSignInFailure(new Error("network unavailable")), "network");
});

test("keeps only safe trace identifiers on authentication failures", () => {
  assert.equal(new AdminAuthFailure("authorization-unavailable", "trace_123-abc").traceId, "trace_123-abc");
  assert.equal(new AdminAuthFailure("authorization-unavailable", "private stack text").traceId, undefined);
});
