import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { AdminApiError } from "../../../../api/admin/adminApiClient.ts";
import { createIdentityReviewService } from "../../../../services/admin/identity-review.service.ts";
import {
  getIdentityRevealRemainingMs,
  getSafeIdentityRevealFailure,
  IDENTITY_REVEAL_DISPLAY_MS,
  createIdentityRevealAttemptLifecycle,
  createIdentityRevealTimer,
} from "./identityReveal.usecase.ts";
import { canRevealIdentityReview, isIdentityReviewPageAttemptCurrent } from "./identityReviewPagination.usecase.ts";

const submissionId = "11111111-1111-4111-8111-111111111111";
const fakeIdentity = { submissionId, fullName: "SYNTHETIC TEST USER", idNumber: "000000000000", dateOfBirth: "2000-01-31" };
const envelope = { data: fakeIdentity, meta: { traceId: "trace-test_123", generatedAt: "2026-12-04T08:00:00Z" } };

test("IDR-002 sends one exact POST with a trimmed reason, abort signal, and no idempotency key", async () => {
  const calls = [];
  const api = createIdentityReviewService({ request: async (...args) => { calls.push(args); return envelope; } });
  const signal = new AbortController().signal;
  assert.deepEqual(await api.revealIdentityReview(submissionId, "  verify account ownership  ", signal), fakeIdentity);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "POST");
  assert.equal(calls[0][1], `identity-reviews/${submissionId}/reveal`);
  assert.deepEqual(calls[0][2].data, { reason: "verify account ownership" });
  assert.equal(calls[0][2].signal, signal);
  assert.equal(calls[0][2].headers, undefined);
});

test("IDR-002 rejects invalid IDs and trimmed reasons before dispatch", async () => {
  let calls = 0;
  const api = createIdentityReviewService({ request: async () => { calls += 1; return envelope; } });
  for (const [id, reason] of [
    ["not-a-uuid", "valid reason"],
    [submissionId, undefined],
    [submissionId, "    abc   "],
    [submissionId, "x".repeat(301)],
    [submissionId, `  ${"x".repeat(301)}  `],
  ]) {
    await assert.rejects(api.revealIdentityReview(id, reason), (error) => error instanceof AdminApiError && error.kind === "validation");
  }
  assert.equal(calls, 0);
});

test("IDR-002 rejects malformed and mismatched responses without retaining raw identity data", async () => {
  const bodies = [
    { ...envelope, data: { ...fakeIdentity, idNumber: "not-twelve-digits" } },
    { ...envelope, data: { ...fakeIdentity, dateOfBirth: "31/01/2000" } },
    { ...envelope, data: { ...fakeIdentity, submissionId: "22222222-2222-4222-8222-222222222222" } },
    { ...envelope, data: { fullName: "SYNTHETIC TEST USER" } },
  ];
  for (const body of bodies) {
    const api = createIdentityReviewService({ request: async () => body });
    await assert.rejects(api.revealIdentityReview(submissionId, "valid reason"), (error) =>
      error instanceof AdminApiError && error.kind === "invalid-response" && error.responseData === undefined && !error.message.includes(fakeIdentity.idNumber));
  }
});

test("IDR-002 does not retry after transport failure", async () => {
  let calls = 0;
  const api = createIdentityReviewService({ request: async () => { calls += 1; throw new AdminApiError("safe", "timeout"); } });
  await assert.rejects(api.revealIdentityReview(submissionId, "valid reason"));
  assert.equal(calls, 1);
});

test("safe reveal failures discard response details and accept only Backend W3C trace IDs", () => {
  const error = new AdminApiError("raw", "server", 502, undefined, { idNumber: fakeIdentity.idNumber }, undefined, "CLIENT_BACKEND_ERROR", "0123456789abcdef0123456789abcdef");
  const safe = getSafeIdentityRevealFailure(error);
  assert.equal(safe.traceId, "0123456789abcdef0123456789abcdef");
  assert.doesNotMatch(safe.message, /000000000000|raw|CLIENT_BACKEND_ERROR/);
  for (const traceId of [fakeIdentity.idNumber, "trace-safe_123", "not-safe/trace", "a".repeat(33)]) {
    assert.equal(getSafeIdentityRevealFailure(new AdminApiError("raw", "server", 502, undefined, undefined, undefined, undefined, traceId)).traceId, undefined);
  }
  assert.equal(getSafeIdentityRevealFailure(new AdminApiError("raw", "conflict", 409)).refreshQueue, true);
});

test("attempt lifecycle blocks duplicates and invalidates close, reopen, session and principal changes", () => {
  const lifecycle = createIdentityRevealAttemptLifecycle();
  const first = lifecycle.begin("actor-a:subject-a:session-a");
  assert.ok(first);
  assert.equal(lifecycle.begin("actor-a:subject-a:session-a"), null);
  assert.equal(first.isCurrent("actor-a:subject-a:session-a"), true);
  assert.equal(first.isCurrent("actor-b:subject-b:session-b"), false);
  assert.equal(first.isCurrent("actor-a:subject-a:session-replaced"), false);

  lifecycle.invalidate();
  assert.equal(first.signal.aborted, true);
  assert.equal(first.isCurrent("actor-a:subject-a:session-a"), false);
  const reopenedSameSubmission = lifecycle.begin("actor-a:subject-a:session-a");
  assert.ok(reopenedSameSubmission);
  assert.equal(first.isCurrent("actor-a:subject-a:session-a"), false);
  assert.equal(reopenedSameSubmission.isCurrent("actor-a:subject-a:session-a"), true);

  lifecycle.invalidate();
  assert.equal(reopenedSameSubmission.signal.aborted, true);
  assert.equal(reopenedSameSubmission.isCurrent("actor-a:subject-a:session-a"), false);
  assert.equal(reopenedSameSubmission.isCurrent(""), false);
});

test("an out-of-order reveal response cannot apply after its dialog attempt is superseded", async () => {
  const lifecycle = createIdentityRevealAttemptLifecycle();
  const first = lifecycle.begin("actor-a:subject-a:session-a");
  let resolveOld;
  const oldResponse = new Promise((resolve) => { resolveOld = resolve; });
  lifecycle.invalidate();
  const reopenedLifecycle = createIdentityRevealAttemptLifecycle();
  const second = reopenedLifecycle.begin("actor-a:subject-a:session-a");
  let displayed = null;
  resolveOld(fakeIdentity);
  const oldData = await oldResponse;
  if (first.isCurrent("actor-a:subject-a:session-a")) displayed = oldData;
  assert.equal(displayed, null);
  assert.equal(second.isCurrent("actor-a:subject-a:session-a"), true);
});

test("one deadline timer survives repeated visibility rescheduling and ignores stale callbacks", () => {
  let nextId = 0;
  const callbacks = new Map();
  const cancelled = new Set();
  const timer = createIdentityRevealTimer((callback) => {
    const id = ++nextId;
    callbacks.set(id, callback);
    return id;
  }, (id) => cancelled.add(id));
  let calls = 0;

  timer.schedule(() => { calls += 1; }, 1000);
  const first = nextId;
  timer.schedule(() => { calls += 1; }, 800);
  const second = nextId;
  timer.schedule(() => { calls += 1; }, 600);
  const third = nextId;
  assert.deepEqual([...cancelled], [first, second]);

  callbacks.get(first)();
  callbacks.get(second)();
  assert.equal(calls, 0);
  assert.equal(getIdentityRevealRemainingMs(61_000, 1_000), 60_000);
  callbacks.get(third)();
  assert.equal(calls, 1);

  timer.clear();
  timer.schedule(() => { calls += 1; }, 1);
  const nextReveal = nextId;
  timer.clear();
  callbacks.get(nextReveal)();
  assert.equal(calls, 1);
});

test("page attempt revision blocks A-to-B-to-A stale rows, refresh selection and stale cursor actions", () => {
  assert.equal(isIdentityReviewPageAttemptCurrent("A", 1, "A", 1), true);
  assert.equal(isIdentityReviewPageAttemptCurrent("A", 1, "B", 2), false);
  assert.equal(isIdentityReviewPageAttemptCurrent("A", 1, "A", 3), false);
  assert.equal(isIdentityReviewPageAttemptCurrent("A", 4, "A", 4), true);
  assert.equal(canRevealIdentityReview("pending_review"), true);
  assert.equal(canRevealIdentityReview("approved"), false);
  assert.equal(canRevealIdentityReview("rejected"), false);
});

test("component binds attempts to keyed query revisions and limits reveal to pending rows", async () => {
  const page = await readFile(new URL("../IdentityReview.page.tsx", import.meta.url), "utf8");
  const dialog = await readFile(new URL("../components/IdentityReviewRevealDialog.tsx", import.meta.url), "utf8");
  assert.match(page, /key=\{`\$\{scope\}:\$\{queryKey\}:\$\{requestRevision\}:\$\{selected\.submissionId\}`\}/);
  assert.match(page, /disabled=\{!currentPageFresh\}/);
  assert.match(page, /setRequestRevision\(\(revision\) => revision \+ 1\)/);
  assert.match(dialog, /if \(!canRevealIdentityReview\(item\.status\)\) return/);
  assert.match(dialog, /item\.status === "pending_review" && \(view === "reason"/);
  assert.match(dialog, /item\.status !== "pending_review"/);
  assert.match(dialog, /type="button"[^>]*onClick=\{onRefresh\}/);
  assert.match(dialog, /revealTimer\.current\.clear\(\)/);
  assert.match(dialog, /timer\.schedule\(updateDeadline/);
  assert.match(dialog, /const timer = revealTimer\.current/);
  assert.match(dialog, /removeEventListener\("visibilitychange"/);
  assert.doesNotMatch(dialog, /aria-live="polite"[^>]*remainingSeconds/);
});

test("display expiry uses a deadline and remains bounded at zero", () => {
  const now = 1000;
  const deadline = now + IDENTITY_REVEAL_DISPLAY_MS;
  assert.equal(getIdentityRevealRemainingMs(deadline, now), 60_000);
  assert.equal(getIdentityRevealRemainingMs(deadline, deadline + 5), 0);
});

test("dialog reveals only after explicit form submission and does not persist or log identity data", async () => {
  const source = await readFile(new URL("../components/IdentityReviewRevealDialog.tsx", import.meta.url), "utf8");
  assert.match(source, /onSubmit=\{submitReveal\}/);
  assert.match(source, /function submitReveal\(event: FormEvent<HTMLFormElement>\)[\s\S]*?handleSubmit\(reveal\)\(event\)/);
  assert.match(source, /revealIdentityReviewUseCase\(item\.submissionId, values\.reason, attempt\.signal\)/);
  assert.match(source, /view === "revealed" && revealed/);
  assert.match(source, /attemptLifecycle\.current\.invalidate\(\)/);
  assert.match(source, /visibilitychange/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|console\.(log|error)|dangerouslySetInnerHTML|navigator\.clipboard/);
  assert.doesNotMatch(source, /revealIdentityReviewUseCase\([^)]*\)\s*;\s*useEffect/);
});
