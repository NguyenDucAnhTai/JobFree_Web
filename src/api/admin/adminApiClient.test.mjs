import assert from "node:assert/strict";
import test from "node:test";
import axios from "axios";
import { createAdminApiClient, AdminApiError } from "./adminApiClient.ts";
import { MoneyDtoSchema, SignedMoneyDtoSchema } from "./adminApi.types.ts";

const origin = "https://admin-api.example.test";
const token = "test-access-token";

function responseAdapter(data, status = 200, onRequest = () => {}) {
  return async (config) => {
    onRequest(config);
    return { data, status, statusText: "OK", headers: {}, config };
  };
}

function jsonResponseAdapter(payload) {
  return async (config) => ({
    data: JSON.stringify(payload),
    status: 200,
    statusText: "OK",
    headers: { "content-type": "application/json" },
    config,
  });
}

function client(adapter, tokenProvider = () => token) {
  return createAdminApiClient({ origin, tokenProvider, adapter });
}

test("builds an internal URL, attaches the provider token and passes request options", async () => {
  let captured;
  const signal = new AbortController().signal;
  const api = client(responseAdapter({ ok: true }, 200, (config) => { captured = config; }));

  const result = await api.request("POST", "/jobs", {
    params: { page: 2 },
    data: { name: "shift" },
    headers: { Authorization: "Bearer caller-token", "X-Test": "yes" },
    signal,
    timeoutMs: 800,
  });

  assert.deepEqual(result, { ok: true });
  assert.equal(captured.baseURL, `${origin}/v1/internal/`);
  assert.equal(captured.url, "jobs");
  assert.deepEqual(captured.params, { page: 2 });
  assert.deepEqual(JSON.parse(captured.data), { name: "shift" });
  assert.equal(captured.headers.get("Authorization"), `Bearer ${token}`);
  assert.equal(captured.headers.get("X-Test"), "yes");
  assert.equal(captured.headers.has("Idempotency-Key"), false);
  assert.equal(captured.signal, signal);
  assert.equal(captured.timeout, 800);
  assert.equal(captured.withCredentials, false);
});

test("does not send when the token provider has no token", async () => {
  let requests = 0;
  const api = client(responseAdapter({}, 200, () => requests++), () => null);
  await assert.rejects(api.request("GET", "jobs"), (error) => {
    assert.ok(error instanceof AdminApiError);
    assert.equal(error.kind, "authentication");
    return true;
  });
  assert.equal(requests, 0);
});

test("normalizes token-provider failures without sending a request", async () => {
  let requests = 0;
  const api = client(responseAdapter({}, 200, () => requests++), async () => { throw new Error("sensitive session detail"); });
  await assert.rejects(api.request("GET", "jobs"), (error) => {
    assert.equal(error.kind, "authentication");
    assert.equal(error.message.includes("sensitive session detail"), false);
    return true;
  });
  assert.equal(requests, 0);
});

test("rejects external, duplicate-prefix and traversal paths before sending", async () => {
  let requests = 0;
  const api = client(responseAdapter({}, 200, () => requests++));
  for (const path of ["https://evil.test/path", "//evil.test/path", "/v1/internal/jobs", "../jobs", "%2e%2e/jobs", "%252e%252e/jobs", "%2f%2fevil.test", "jobs\n/evil", "jobs\u0000"]) {
    await assert.rejects(api.request("GET", path));
  }
  assert.equal(requests, 0);
  assert.throws(() => createAdminApiClient({ origin: "https://api.test/v1", tokenProvider: () => token }));
  assert.throws(() => createAdminApiClient({ origin: "http://api.test", tokenProvider: () => token }));
  assert.throws(() => createAdminApiClient({ origin: "http://localhost:5000", tokenProvider: () => token }));
  assert.doesNotThrow(() => createAdminApiClient({ origin: "http://localhost:5000", tokenProvider: () => token, allowLoopbackHttp: true }));
});

test("returns response bodies unchanged, including text and empty responses", async () => {
  assert.equal(await client(responseAdapter("plain text")).request("GET", "health"), "plain text");
  assert.equal(await client(responseAdapter(undefined, 204)).request("DELETE", "jobs/1"), undefined);
});

test("rejects malformed JSON while preserving non-JSON text", async () => {
  const malformedJson = async (config) => ({
    data: "{broken",
    status: 500,
    statusText: "Internal Server Error",
    headers: { "content-type": "application/json" },
    config,
  });
  await assert.rejects(client(malformedJson).request("GET", "jobs"), (error) => {
    assert.equal(error.kind, "invalid-response");
    assert.equal(error.status, 500);
    return true;
  });
});

test("normalizes HTTP errors without exposing raw server details in the message", async () => {
  let requests = 0;
  const adapter = async (config) => {
    requests++;
    const response = { data: { code: "VERSION_CONFLICT", traceId: "trace-123", secret: "do-not-display" }, status: 409, statusText: "Conflict", headers: { "x-correlation-id": "trace-123" }, config };
    throw new axios.AxiosError("request failed", "ERR_BAD_REQUEST", config, undefined, response);
  };
  await assert.rejects(client(adapter).request("POST", "jobs"), (error) => {
    assert.ok(error instanceof AdminApiError);
    assert.equal(error.kind, "conflict");
    assert.equal(error.status, 409);
    assert.deepEqual(error.responseData, { code: "VERSION_CONFLICT", traceId: "trace-123", secret: "do-not-display" });
    assert.equal(error.responseHeaders.get("x-correlation-id"), "trace-123");
    assert.equal(error.backendCode, "VERSION_CONFLICT");
    assert.equal(error.traceId, "trace-123");
    assert.equal(error.message.includes("do-not-display"), false);
    return true;
  });
  assert.equal(requests, 1);
});

test("classifies all documented HTTP status groups and preserves 5xx Problem Details", async () => {
  for (const [status, kind] of [[400, "validation"], [422, "validation"], [401, "authentication"], [403, "forbidden"], [404, "not-found"], [409, "conflict"], [429, "rate-limited"], [500, "server"], [503, "dependency-unavailable"]]) {
    const adapter = async (config) => {
      const response = { data: { code: status === 503 ? "DEPENDENCY_UNAVAILABLE" : "INTERNAL_ERROR", traceId: "trace-5xx" }, status, statusText: "HTTP error", headers: {}, config };
      throw new axios.AxiosError("request failed", status >= 500 ? "ERR_BAD_RESPONSE" : "ERR_BAD_REQUEST", config, undefined, response);
    };
    await assert.rejects(client(adapter).request("GET", "jobs"), (error) => {
      assert.equal(error.kind, kind, `status ${status}`);
      assert.equal(error.status, status);
      if (status >= 500) {
        assert.equal(error.backendCode, status === 503 ? "DEPENDENCY_UNAVAILABLE" : "INTERNAL_ERROR");
        assert.equal(error.traceId, "trace-5xx");
      }
      return true;
    });
  }
  const response = {
    data: JSON.stringify({ type: "about:blank", title: "Unavailable", status: 503, code: "DEPENDENCY_UNAVAILABLE", traceId: "trace-from-json" }),
    status: 503,
    statusText: "Service Unavailable",
    headers: { "content-type": "application/problem+json" },
  };
  const adapter = async (config) => { throw new axios.AxiosError("request failed", "ERR_BAD_RESPONSE", config, undefined, { ...response, config }); };
  await assert.rejects(client(adapter).request("GET", "jobs"), (error) => {
    assert.equal(error.kind, "dependency-unavailable");
    assert.equal(error.backendCode, "DEPENDENCY_UNAVAILABLE");
    assert.equal(error.traceId, "trace-from-json");
    return true;
  });
});

test("cancels while the token provider is still pending and never dispatches", async () => {
  const controller = new AbortController();
  let requests = 0;
  const api = client(responseAdapter({}, 200, () => requests++), () => new Promise(() => {}));
  const pending = api.request("GET", "jobs", { signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { kind: "cancelled" });
  assert.equal(requests, 0);
});

test("does not dispatch a newer account token for a request from an aborted session", async () => {
  let resolveToken;
  let requests = 0;
  const controller = new AbortController();
  const api = client(responseAdapter({}, 200, () => requests++), () => new Promise((resolve) => { resolveToken = resolve; }));
  const pending = api.request("GET", "jobs", { signal: controller.signal });
  await new Promise((resolve) => setImmediate(resolve));
  controller.abort();
  resolveToken("new-account-token");
  await assert.rejects(pending, { kind: "cancelled" });
  assert.equal(requests, 0);
});

test("classifies cancellation and timeout and never retries a failed request", async () => {
  let requests = 0;
  const cancelledAdapter = async (config) => {
    requests++;
    throw new axios.AxiosError("cancelled", "ERR_CANCELED", config);
  };
  await assert.rejects(client(cancelledAdapter).request("GET", "jobs"), { kind: "cancelled" });

  const timeoutAdapter = async (config) => {
    requests++;
    throw new axios.AxiosError("timeout", "ECONNABORTED", config);
  };
  await assert.rejects(client(timeoutAdapter).request("POST", "payments"), { kind: "timeout" });
  assert.equal(requests, 2);
});

test("money schemas enforce canonical VND int64 strings without Number conversion", () => {
  const parseMoney = (amount, currency = "VND") => MoneyDtoSchema.safeParse({ amount, currency });
  const parseSignedMoney = (amount, currency = "VND") => SignedMoneyDtoSchema.safeParse({ amount, currency });
  const exact = "9007199254740993";

  assert.equal(parseMoney("0").data.amount, "0");
  assert.equal(parseMoney("280000").data.amount, "280000");
  assert.equal(parseMoney(exact).data.amount, exact);
  assert.equal(parseMoney("9223372036854775807").data.amount, "9223372036854775807");
  assert.equal(parseSignedMoney("-1").data.amount, "-1");
  assert.equal(parseSignedMoney("-9223372036854775808").data.amount, "-9223372036854775808");
  assert.equal(parseSignedMoney("9223372036854775807").data.amount, "9223372036854775807");

  for (const parse of [parseMoney, parseSignedMoney]) {
    for (const amount of ["", "abc", "1.5", "1e3", " 1", "1 ", "+1", "01", "-0", 1, null, "999999999999999999999999999999999999999999999"]) {
      assert.doesNotThrow(() => parse(amount));
      assert.equal(parse(amount).success, false, `rejected amount: ${String(amount)}`);
    }
    assert.equal(parse("10", "USD").success, false);
    assert.equal(parse("10", "").success, false);
  }
  assert.equal(parseMoney("-1").success, false);
  assert.equal(parseMoney("9223372036854775808").success, false);
  assert.equal(parseSignedMoney("9223372036854775808").success, false);
  assert.equal(parseSignedMoney("-9223372036854775809").success, false);
});

test("transport preserves ApiEnvelope fixture and exact money strings without unwrapping", async () => {
  const fixture = {
    data: { amount: { amount: "9007199254740993", currency: "VND" } },
    meta: { traceId: "trace-envelope", generatedAt: "2026-11-05T03:00:00Z" },
  };
  const result = await client(jsonResponseAdapter(fixture)).request("GET", "payments/fixture");
  assert.deepEqual(result, fixture);
  assert.equal(result.data.amount.amount, "9007199254740993");
  assert.equal(result.meta.traceId, fixture.meta.traceId);
  assert.equal(result.meta.generatedAt, fixture.meta.generatedAt);
});

test("transport preserves ApiCursorEnvelope fixture with a non-null cursor", async () => {
  const fixture = {
    data: [{ id: "payment-1", amount: { amount: "280000", currency: "VND" } }],
    meta: { traceId: "trace-cursor", generatedAt: "2026-11-05T03:00:00Z" },
    page: { nextCursor: "opaque-next-cursor", hasMore: true, pageSize: 50 },
  };
  assert.deepEqual(await client(jsonResponseAdapter(fixture)).request("GET", "payments/fixture"), fixture);
});

test("transport preserves ApiCursorEnvelope fixture with a null cursor", async () => {
  const fixture = {
    data: [],
    meta: { traceId: "trace-cursor-end", generatedAt: "2026-11-05T03:00:00Z" },
    page: { nextCursor: null, hasMore: false, pageSize: 50 },
  };
  assert.deepEqual(await client(jsonResponseAdapter(fixture)).request("GET", "payments/fixture"), fixture);
});

test("transport preserves ApiPagedEnvelope page-number metadata", async () => {
  const fixture = {
    data: [{ id: "case-1" }],
    meta: { traceId: "trace-page", generatedAt: "2026-11-05T03:00:00Z" },
    page: { page: 2, pageSize: 25, totalCount: 31, totalPages: 2 },
  };
  assert.deepEqual(await client(jsonResponseAdapter(fixture)).request("GET", "cases"), fixture);
});
