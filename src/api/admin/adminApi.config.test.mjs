import assert from "node:assert/strict";
import test from "node:test";
import { isAdminApiRequestAllowed, isAdminApiResponseCurrent, shouldRefreshAdminAuthorization } from "./adminApi.config.ts";
import { AdminApiError } from "./adminApiClient.ts";

test("only AUTH-002 can use the bootstrap token before verified authorization", () => {
  assert.equal(isAdminApiRequestAllowed("GET", "/session-context", "bootstrap"), true);
  assert.equal(isAdminApiRequestAllowed("POST", "/session-context", "bootstrap"), false);
  assert.equal(isAdminApiRequestAllowed("GET", "/catalog", "bootstrap"), false);
  assert.equal(isAdminApiRequestAllowed("GET", "/session-context", "denied"), false);
});

test("business requests require a verified authorization state", () => {
  assert.equal(isAdminApiRequestAllowed("GET", "/catalog", "verified"), true);
  assert.equal(isAdminApiRequestAllowed("POST", "/payments", "verified"), true);
  assert.equal(isAdminApiRequestAllowed("GET", "/catalog", "denied"), false);
});

test("only authentication expiry and Backend capability denial refresh authorization", () => {
  assert.equal(shouldRefreshAdminAuthorization(new AdminApiError("expired", "authentication", 401)), true);
  assert.equal(shouldRefreshAdminAuthorization(new AdminApiError("denied", "forbidden", 403, undefined, undefined, undefined, "CAPABILITY_REQUIRED")), true);
  assert.equal(shouldRefreshAdminAuthorization(new AdminApiError("other forbidden", "forbidden", 403, undefined, undefined, undefined, "UNRECOGNIZED_TEST_CODE")), false);
  assert.equal(shouldRefreshAdminAuthorization(new AdminApiError("unavailable", "dependency-unavailable", 503, undefined, undefined, undefined, "DEPENDENCY_UNAVAILABLE")), false);
});

test("late API responses are discarded after session cancellation or authorization loss", () => {
  const controller = new AbortController();
  assert.equal(isAdminApiResponseCurrent(false, controller.signal, "verified"), true);
  controller.abort();
  assert.equal(isAdminApiResponseCurrent(false, controller.signal, "verified"), false);
  assert.equal(isAdminApiResponseCurrent(false, undefined, "denied"), false);
});
