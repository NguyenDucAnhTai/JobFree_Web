import assert from "node:assert/strict";
import test from "node:test";
import { adminLoginSchema } from "./admin-login.schema.ts";

const valid = { email: "ops@jobfree.vn", password: "Secret Pass 123" };

test("accepts a valid email and non-empty password", () => {
  assert.equal(adminLoginSchema.safeParse(valid).success, true);
});

test("rejects an empty email", () => {
  assert.equal(adminLoginSchema.safeParse({ ...valid, email: "" }).success, false);
});

test("rejects whitespace-only email", () => {
  assert.equal(adminLoginSchema.safeParse({ ...valid, email: "   " }).success, false);
});

test("rejects malformed email", () => {
  assert.equal(adminLoginSchema.safeParse({ ...valid, email: "not-an-email" }).success, false);
});

test("trims surrounding email whitespace", () => {
  const result = adminLoginSchema.safeParse({ ...valid, email: "  ops@jobfree.vn  " });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.email, "ops@jobfree.vn");
});

test("rejects an empty password", () => {
  assert.equal(adminLoginSchema.safeParse({ ...valid, password: "" }).success, false);
});

test("preserves the exact password including surrounding spaces", () => {
  const password = "  Secret Pass 123  ";
  const result = adminLoginSchema.safeParse({ ...valid, password });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.password, password);
});

test("rejects missing fields", () => {
  assert.equal(adminLoginSchema.safeParse({}).success, false);
});

test("rejects values of invalid field types", () => {
  assert.equal(adminLoginSchema.safeParse({ email: 17, password: false }).success, false);
});
