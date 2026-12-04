import assert from "node:assert/strict";
import test from "node:test";
import { keepGuestContentMounted } from "./guest-guard.util.ts";

test("keeps the login route mounted only for a user-initiated authentication attempt", () => {
  assert.equal(keepGuestContentMounted("authenticating"), true);
  assert.equal(keepGuestContentMounted("verifying-login"), true);
  assert.equal(keepGuestContentMounted("initializing"), false);
  assert.equal(keepGuestContentMounted("verifying-session"), false);
  assert.equal(keepGuestContentMounted("authenticated"), false);
  assert.equal(keepGuestContentMounted("unavailable"), false);
});
