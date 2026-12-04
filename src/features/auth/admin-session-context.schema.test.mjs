import assert from "node:assert/strict";
import test from "node:test";
import { adminSessionContextEnvelopeSchema } from "./admin-session-context.schema.ts";

const valid = {
  data: {
    actorId: "550e8400-e29b-41d4-a716-446655440000",
    authSubject: "550e8400-e29b-41d4-a716-446655440001",
    sessionId: "550e8400-e29b-41d4-a716-446655440002",
    displayName: "Admin User",
    email: "admin@example.test",
    status: "ACTIVE",
    roles: ["admin_system"],
    capabilities: ["analytics.read", "accounts.read"],
    sessionNotAfter: null,
  },
  meta: { traceId: "trace-test", generatedAt: "2026-12-03T10:00:00Z" },
};

test("maps each supported Backend role and preserves capabilities", () => {
  const expected = ["ADMIN_SYSTEM", "ADMIN_DATA", "CUSTOMER_SUPPORT"];
  for (const [role, mapped] of [["admin_system", expected[0]], ["admin_data", expected[1]], ["staff", expected[2]]]) {
    const result = adminSessionContextEnvelopeSchema.parse({ ...valid, data: { ...valid.data, roles: [role] } });
    assert.equal(result.principal.role, mapped);
    assert.deepEqual(result.principal.capabilities, valid.data.capabilities);
  }
});

test("rejects empty, multiple, and unknown role arrays", () => {
  for (const roles of [[], ["admin_system", "staff"], ["root"]]) {
    const result = adminSessionContextEnvelopeSchema.safeParse({ ...valid, data: { ...valid.data, roles } });
    assert.equal(result.success, false);
    if (!result.success) assert.equal(result.error.issues.some((issue) => issue.path.join(".") === "data.roles"), true);
  }
});

test("rejects inactive principals and malformed identity or envelope fields", () => {
  assert.equal(adminSessionContextEnvelopeSchema.safeParse({ ...valid, data: { ...valid.data, status: "LOCKED" } }).success, false);
  assert.equal(adminSessionContextEnvelopeSchema.safeParse({ ...valid, data: { ...valid.data, actorId: "bad" } }).success, false);
  assert.equal(adminSessionContextEnvelopeSchema.safeParse({ ...valid, meta: {} }).success, false);
});

test("accepts nullable expiry and validates non-null expiry timestamps", () => {
  assert.equal(adminSessionContextEnvelopeSchema.safeParse(valid).success, true);
  assert.equal(adminSessionContextEnvelopeSchema.safeParse({ ...valid, data: { ...valid.data, sessionNotAfter: "not-a-date" } }).success, false);
  assert.equal(adminSessionContextEnvelopeSchema.safeParse({ ...valid, data: { ...valid.data, sessionNotAfter: "2000-01-01T00:00:00Z" } }).success, false);
});
