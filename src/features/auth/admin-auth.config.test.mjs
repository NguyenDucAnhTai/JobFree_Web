import assert from "node:assert/strict";
import test from "node:test";
import { isBrowserSafeSupabaseKey, isValidAdminSupabaseConfig } from "./admin-auth.config.ts";

test("accepts an HTTPS Supabase project root and a publishable key", () => {
  assert.equal(
    isValidAdminSupabaseConfig("https://project.supabase.co/", "sb_publishable_example"),
    true,
  );
});

test("rejects non-root or non-HTTPS Supabase URLs", () => {
  assert.equal(isValidAdminSupabaseConfig("https://project.supabase.co/auth/v1/", "sb_publishable_example"), false);
  assert.equal(isValidAdminSupabaseConfig("http://project.supabase.co/", "sb_publishable_example"), false);
});

test("rejects secret keys and service-role JWTs", () => {
  const serviceKey = `e30.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.sig`;
  assert.equal(isBrowserSafeSupabaseKey("sb_secret_example"), false);
  assert.equal(isBrowserSafeSupabaseKey(serviceKey), false);
  assert.equal(isBrowserSafeSupabaseKey(""), false);
});

test("accepts only an anon JWT as the legacy public-key format", () => {
  const anonKey = `e30.${Buffer.from(JSON.stringify({ role: "anon" })).toString("base64url")}.sig`;
  assert.equal(isBrowserSafeSupabaseKey(anonKey), true);
});
