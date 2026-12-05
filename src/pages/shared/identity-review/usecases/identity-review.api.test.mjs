import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { AdminApiError } from "../../../../api/admin/adminApiClient.ts";
import { createIdentityReviewService } from "../../../../services/admin/identity-review.service.ts";
import {
  createIdentityReviewRequestLifecycle,
  getSelectedIdentityReview,
  isIdentityReviewPageAttemptCurrent,
  isIdentityReviewRequestCurrent,
  nextIdentityReviewCursors,
  previousIdentityReviewCursors,
  resetIdentityReviewCursors,
} from "./identityReviewPagination.usecase.ts";

const item = {
  submissionId: "d9a13e5c-8c20-4d1a-89c1-a1b2c3d4e5f6",
  profileId: "de29c389-006c-4825-9d77-05b6a4d3f2e1",
  role: "worker",
  accountFullNameMasked: "N*** V***",
  idFullNameMasked: "N*** V***",
  maskedIdNumber: "*********123",
  dateOfBirthMasked: "**/**/1990",
  submittedAt: "2026-12-01T08:00:00Z",
  status: "pending_review",
  decidedAt: null,
  decidedByStaffId: null,
};
const envelope = { data: { items: [item], nextCursor: "opaque-next" }, meta: { traceId: "trace-test", generatedAt: "2026-12-01T08:01:00Z" } };

test("IDR list sends only the contract GET with defaults and returns parsed masked items", async () => {
  const calls = [];
  const api = createIdentityReviewService({ request: async (...args) => { calls.push(args); return envelope; } });
  const signal = new AbortController().signal;
  const result = await api.getIdentityReviews({}, signal);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "GET");
  assert.equal(calls[0][1], "identity-reviews");
  assert.deepEqual(calls[0][2].params, { status: "pending_review", limit: 50 });
  assert.equal(calls[0][2].signal, signal);
  assert.deepEqual(result, envelope.data);
});

test("IDR list passes role, cursor, status and limit without changing the opaque cursor", async () => {
  let request;
  const api = createIdentityReviewService({ request: async (...args) => { request = args; return envelope; } });
  await api.getIdentityReviews({ status: "approved", role: "employer", cursor: "opaque/%2F", limit: 100 });
  assert.deepEqual(request[2].params, { status: "approved", role: "employer", cursor: "opaque/%2F", limit: 100 });
});

test("IDR list rejects malformed success payloads without exposing validation details", async () => {
  const api = createIdentityReviewService({ request: async () => ({ ...envelope, data: { ...envelope.data, items: [{ ...item, maskedIdNumber: 123 }] } }) });
  await assert.rejects(api.getIdentityReviews({}), (error) => error instanceof AdminApiError && error.kind === "invalid-response" && !error.message.includes("123"));
});

test("IDR list rejects complete identity values and accepts documented masking variations safely", async () => {
  const accepted = [
    { maskedIdNumber: "•••• ••••• 123", dateOfBirthMasked: "••/••/1990" },
    { maskedIdNumber: "XXX-XXX-123", dateOfBirthMasked: "**-**-1990" },
  ];
  for (const values of accepted) {
    const api = createIdentityReviewService({ request: async () => ({ ...envelope, data: { ...envelope.data, items: [{ ...item, ...values }] } }) });
    assert.equal((await api.getIdentityReviews({})).items.length, 1);
  }

  for (const values of [
    { maskedIdNumber: "012345678901", dateOfBirthMasked: "**/**/1990" },
    { maskedIdNumber: "*********123", dateOfBirthMasked: "01/02/1990" },
    { maskedIdNumber: "*********12", dateOfBirthMasked: "**/**/1990" },
  ]) {
    const unsafe = createIdentityReviewService({ request: async () => ({ ...envelope, data: { ...envelope.data, items: [{ ...item, ...values }] } }) });
    await assert.rejects(unsafe.list({}), (error) => error instanceof AdminApiError && error.kind === "invalid-response" && !error.message.includes(values.maskedIdNumber));
  }
});

test("masked name fields accept legitimate nonempty strings and reject blank values safely", async () => {
  const valid = createIdentityReviewService({ request: async () => ({ ...envelope, data: { ...envelope.data, items: [{ ...item, accountFullNameMasked: "T*** U***", idFullNameMasked: "Ng***" }] } }) });
  assert.equal((await valid.list({})).items[0].accountFullNameMasked, "T*** U***");
  const invalid = createIdentityReviewService({ request: async () => ({ ...envelope, data: { ...envelope.data, items: [{ ...item, accountFullNameMasked: "   " }] } }) });
  await assert.rejects(invalid.list({}), (error) => error instanceof AdminApiError && error.kind === "invalid-response" && !error.message.includes("   "));
});

test("IDR list validates filters and page size before sending a request", async () => {
  let calls = 0;
  const api = createIdentityReviewService({ request: async () => { calls += 1; return envelope; } });
  await assert.rejects(api.getIdentityReviews({ status: "unknown" }));
  await assert.rejects(api.getIdentityReviews({ limit: 101 }));
  assert.equal(calls, 0);
});

const decisionEnvelope = (decision, submissionId = item.submissionId) => ({
  data: { submissionId, status: decision === "approve" ? "approved" : "rejected" },
  meta: { traceId: "decision-trace", generatedAt: "2026-12-01T08:01:00Z" },
});
const decisionKey = "22222222-2222-4222-8222-222222222222";

test("IDR decision sends exact POST, normalized body, UUID idempotency key, and signal", async () => {
  const calls = [];
  const api = createIdentityReviewService({ request: async (...args) => { calls.push(args); return decisionEnvelope("reject"); } });
  const signal = new AbortController().signal;
  assert.deepEqual(await api.decideIdentityReview(item.submissionId, { decision: "reject", reason: "  Data does not match  " }, decisionKey, signal), {
    submissionId: item.submissionId, status: "rejected",
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "POST");
  assert.equal(calls[0][1], "identity-reviews/" + item.submissionId + "/decision");
  assert.deepEqual(calls[0][2].data, { decision: "reject", reason: "Data does not match" });
  assert.deepEqual(calls[0][2].headers, { "Idempotency-Key": decisionKey });
  assert.equal(calls[0][2].signal, signal);
});

test("IDR decision accepts omitted or null optional approval reason and omits a blank reason", async () => {
  for (const request of [{ decision: "approve" }, { decision: "approve", reason: null }, { decision: "approve", reason: "   " }]) {
    let sent;
    const api = createIdentityReviewService({ request: async (...args) => { sent = args; return decisionEnvelope("approve"); } });
    await api.decideIdentityReview(item.submissionId, request, decisionKey);
    assert.deepEqual(sent[2].data, { decision: "approve" });
  }
  let sent;
  const api = createIdentityReviewService({ request: async (...args) => { sent = args; return decisionEnvelope("approve"); } });
  await api.decideIdentityReview(item.submissionId, { decision: "approve", reason: "  Checked source  " }, decisionKey);
  assert.deepEqual(sent[2].data, { decision: "approve", reason: "Checked source" });
});

test("IDR decision validates trimmed rejection reason and the 5-300 character range", async () => {
  let calls = 0;
  const api = createIdentityReviewService({ request: async () => { calls += 1; return decisionEnvelope("reject"); } });
  for (const reason of [undefined, null, "  ", " no ", "x".repeat(301)]) {
    await assert.rejects(api.decideIdentityReview(item.submissionId, { decision: "reject", reason }, decisionKey),
      (error) => error instanceof AdminApiError && error.kind === "validation");
  }
  await api.decideIdentityReview(item.submissionId, { decision: "reject", reason: " " + "x".repeat(300) + " " }, decisionKey);
  assert.equal(calls, 1);
});

test("IDR decision rejects invalid ID, decision, reason, or non-UUID key before dispatch", async () => {
  let calls = 0;
  const api = createIdentityReviewService({ request: async () => { calls += 1; return decisionEnvelope("approve"); } });
  for (const [id, request, key] of [
    ["invalid", { decision: "approve" }, decisionKey],
    [item.submissionId, { decision: "maybe" }, decisionKey],
    [item.submissionId, { decision: "approve", reason: "tiny" }, decisionKey],
    [item.submissionId, { decision: "approve" }, "not-a-uuid"],
    [item.submissionId, { decision: "approve" }, "00000000-0000-0000-0000-000000000000"],
  ]) {
    await assert.rejects(api.decideIdentityReview(id, request, key),
      (error) => error instanceof AdminApiError && error.kind === "validation");
  }
  assert.equal(calls, 0);
});

test("IDR decision requires response submission and status to match the confirmed intent", async () => {
  for (const response of [
    decisionEnvelope("approve", "33333333-3333-4333-8333-333333333333"),
    { ...decisionEnvelope("approve"), data: { ...decisionEnvelope("approve").data, status: "rejected" } },
    { data: { submissionId: item.submissionId, status: "approved" }, meta: {} },
  ]) {
    const api = createIdentityReviewService({ request: async () => response });
    await assert.rejects(api.decideIdentityReview(item.submissionId, { decision: "approve" }, decisionKey),
      (error) => error instanceof AdminApiError && error.kind === "invalid-response" && error.responseData === undefined);
  }
});

test("IDR decision does not automatically retry after an uncertain transport error", async () => {
  let calls = 0;
  const api = createIdentityReviewService({ request: async () => { calls += 1; throw new AdminApiError("safe", "timeout"); } });
  await assert.rejects(api.decideIdentityReview(item.submissionId, { decision: "approve" }, decisionKey));
  assert.equal(calls, 1);
});

test("IDR list accepts an empty queue and a null next cursor", async () => {
  const api = createIdentityReviewService({ request: async () => ({ ...envelope, data: { items: [], nextCursor: null } }) });
  assert.deepEqual(await api.getIdentityReviews({}), { items: [], nextCursor: null });
});

test("IDR list rejects missing required cursor metadata and overlong opaque cursors", async () => {
  const malformed = createIdentityReviewService({ request: async () => ({ ...envelope, data: { items: [] } }) });
  await assert.rejects(malformed.list({}));
  const api = createIdentityReviewService({ request: async () => envelope });
  await assert.rejects(api.getIdentityReviews({ cursor: "x".repeat(513) }));
});

test("cursor navigation never invents a next page and avoids repeating opaque cursors", () => {
  assert.deepEqual(nextIdentityReviewCursors([undefined], null), [undefined]);
  assert.deepEqual(nextIdentityReviewCursors([undefined, "cursor-a"], "cursor-a"), [undefined, "cursor-a"]);
  const next = nextIdentityReviewCursors([undefined], "cursor-a");
  assert.deepEqual(next, [undefined, "cursor-a"]);
  assert.deepEqual(previousIdentityReviewCursors(next), [undefined]);
  assert.deepEqual(resetIdentityReviewCursors(), [undefined]);
});

test("stale, cancelled, revoked or changed-session identity-review responses cannot be applied", () => {
  const controller = new AbortController();
  assert.equal(isIdentityReviewRequestCurrent(2, 2, controller.signal, "session-a", "session-a"), true);
  assert.equal(isIdentityReviewRequestCurrent(1, 2, controller.signal, "session-a", "session-a"), false);
  assert.equal(isIdentityReviewRequestCurrent(2, 2, controller.signal, "session-a", "session-b"), false);
  assert.equal(isIdentityReviewRequestCurrent(2, 2, controller.signal, "session-a", ""), false);
  controller.abort();
  assert.equal(isIdentityReviewRequestCurrent(2, 2, controller.signal, "session-a", "session-a"), false);
});

test("request lifecycle cancels obsolete filter requests and ignores out-of-order and revoked results", async () => {
  const lifecycle = createIdentityReviewRequestLifecycle();
  let resolveOld;
  let resolveNew;
  const oldResponse = new Promise((resolve) => { resolveOld = resolve; });
  const newResponse = new Promise((resolve) => { resolveNew = resolve; });
  let applied = [];
  const first = lifecycle.begin("principal-a:session-a");
  const second = lifecycle.begin("principal-a:session-a");
  assert.equal(first.signal.aborted, true);
  resolveNew({ lease: second, value: "new-role" });
  resolveOld({ lease: first, value: "old-status" });
  for (const { lease, value } of await Promise.all([oldResponse, newResponse])) {
    if (lease.isCurrent("principal-a:session-a")) applied.push(value);
  }
  assert.deepEqual(applied, ["new-role"]);

  const retry = lifecycle.begin("principal-a:session-a");
  assert.equal(second.signal.aborted, true);
  retry.cancel();
  assert.equal(retry.signal.aborted, true);
  assert.equal(retry.isCurrent("principal-a:session-a"), false);
  assert.equal(retry.isCurrent("principal-b:session-b"), false);
});

test("selected masked detail disappears when it is absent from the current page", () => {
  assert.equal(getSelectedIdentityReview([item], item.submissionId), item);
  assert.equal(getSelectedIdentityReview([], item.submissionId), null);
});

test("masked list detail stays page-bound and the decision API is explicit", async () => {
  const page = await readFile(new URL("../IdentityReview.page.tsx", import.meta.url), "utf8");
  const apiSource = await readFile(new URL("../../../../services/admin/identity-review.service.ts", import.meta.url), "utf8");
  assert.match(page, /getSelectedIdentityReview\(currentItems, selectedItem\?\.id \?\? null\)/);
  assert.match(page, /isIdentityReviewPageAttemptCurrent\(selectedItem\?\.key, selectedItem\?\.requestRevision, queryKey, requestRevision\)/);
  assert.match(page, /key=\{`\$\{scope\}:\$\{queryKey\}:\$\{requestRevision\}:\$\{selected\.submissionId\}`\}/);
  assert.match(page, /disabled=\{!currentPageFresh\}/);
  assert.match(page, /Lọc hồ sơ xác minh/);
  assert.match(page, /Danh sách hồ sơ xác minh/);
  assert.match(page, /<IdentityReviewQueue key=\{scope \|\| "unauthorized"\}/);
  assert.ok(page.includes('value: "pending_review"'));
  assert.ok(page.includes('value: "approved"'));
  assert.ok(page.includes('value: "rejected"'));
  assert.ok(page.includes("setRole(value); resetFilters();"));
  assert.ok(page.includes("setLimit(Number(value)); resetFilters();"));
  assert.equal(isIdentityReviewPageAttemptCurrent("A", 1, "A", 3), false);
  assert.match(apiSource, /client\.request\("GET", "identity-reviews"/);
  assert.match(apiSource, /client\.request\("POST", `identity-reviews\/\$\{id\.data\}\/reveal`/);
  assert.match(apiSource, /client\.request\("POST", `identity-reviews\/\$\{id\.data\}\/decision`/);
  assert.match(apiSource, /"Idempotency-Key": key\.data/);
});
