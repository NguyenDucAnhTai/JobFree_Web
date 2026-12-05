import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { AdminApiError } from "../../../../api/admin/adminApiClient.ts";
import {
  createIdentityReviewDecisionLifecycle,
  getSafeIdentityReviewDecisionFailure,
  sameIdentityReviewDecisionIntent,
} from "./identityReviewDecision.usecase.ts";

const key = "33333333-3333-4333-8333-333333333333";
const intent = {
  actorId: "actor-a",
  authSubject: "subject-a",
  sessionId: "session-a",
  submissionId: "11111111-1111-4111-8111-111111111111",
  decision: "reject",
  reason: "Does not match",
};

test("decision lifecycle creates one UUID only after begin and blocks duplicate submit", () => {
  let generated = 0;
  const lifecycle = createIdentityReviewDecisionLifecycle(() => { generated += 1; return key; });
  assert.equal(lifecycle.getState().status, "idle");
  const first = lifecycle.begin(intent);
  assert.equal(generated, 1);
  assert.equal(first.attempt.idempotencyKey, key);
  assert.equal(lifecycle.getState().status, "submitting");
  assert.equal(lifecycle.begin(intent), null);
  assert.equal(generated, 1);
  assert.equal(first.isCurrent(intent), true);
});

test("uncertain same-intent retry preserves key while changed payload or scope is rejected", () => {
  const lifecycle = createIdentityReviewDecisionLifecycle(() => key);
  const first = lifecycle.begin(intent);
  first.markUncertain();
  const changedDecision = lifecycle.begin({ ...intent, decision: "approve", reason: undefined });
  assert.equal(changedDecision, null);
  const changedReason = lifecycle.begin({ ...intent, reason: "Changed decision reason" });
  assert.equal(changedReason, null);
  const changedActor = lifecycle.begin({ ...intent, actorId: "actor-b" });
  assert.equal(changedActor, null);
  const retry = lifecycle.begin(intent);
  assert.equal(retry.attempt.idempotencyKey, first.attempt.idempotencyKey);
  assert.equal(retry.isCurrent(intent), true);
});

test("new intent gets a new key only after prior attempt is explicitly cleared", () => {
  const keys = [key, "44444444-4444-4444-8444-444444444444"];
  const lifecycle = createIdentityReviewDecisionLifecycle(() => keys.shift());
  const first = lifecycle.begin(intent);
  first.clear();
  const next = lifecycle.begin({ ...intent, decision: "approve", reason: undefined });
  assert.equal(next.attempt.idempotencyKey, "44444444-4444-4444-8444-444444444444");
});

test("decision attempt is bound to actor, subject, session and submission intent", () => {
  const attempt = { ...intent, idempotencyKey: key };
  assert.equal(sameIdentityReviewDecisionIntent(attempt, intent), true);
  for (const change of [
    { actorId: "actor-b" },
    { authSubject: "subject-b" },
    { sessionId: "session-b" },
    { submissionId: "22222222-2222-4222-8222-222222222222" },
    { decision: "approve" },
    { reason: "Other reason" },
  ]) {
    assert.equal(sameIdentityReviewDecisionIntent(attempt, { ...intent, ...change }), false);
  }
});

test("session invalidation aborts pending request and rejects late result", () => {
  const lifecycle = createIdentityReviewDecisionLifecycle(() => key);
  const lease = lifecycle.begin(intent);
  assert.equal(lease.isCurrent(intent), true);
  lifecycle.invalidate();
  assert.equal(lease.signal.aborted, true);
  assert.equal(lease.isCurrent(intent), false);
  assert.equal(lifecycle.getState().attempt, null);
});

test("bad UUID generator fails closed instead of dispatching a decision", () => {
  const lifecycle = createIdentityReviewDecisionLifecycle(() => "not-a-uuid");
  assert.throws(() => lifecycle.begin(intent), /UUID/);
  assert.equal(lifecycle.getState().attempt, null);
});

test("failure mapping distinguishes conflict and uncertain result without exposing raw content", () => {
  const raw = new AdminApiError("sensitive response", "server", 503, undefined, { idNumber: "000000000000" });
  const uncertain = getSafeIdentityReviewDecisionFailure(raw);
  assert.equal(uncertain.kind, "uncertain");
  assert.doesNotMatch(uncertain.message, /sensitive|000000000000/);

  for (const backendCode of ["IDENTITY_REVIEW_NOT_PENDING", "CONCURRENCY_CONFLICT", "IDEMPOTENCY_KEY_REUSED"]) {
    const conflict = getSafeIdentityReviewDecisionFailure(new AdminApiError("raw", "conflict", 409, undefined, undefined, undefined, backendCode));
    assert.equal(conflict.kind, "conflict");
    assert.doesNotMatch(conflict.message, /raw|000000000000|CONCURRENCY_CONFLICT/);
  }

  assert.equal(getSafeIdentityReviewDecisionFailure(new AdminApiError("raw", "validation", 400)).kind, "definitive");
  assert.equal(getSafeIdentityReviewDecisionFailure(new AdminApiError("raw", "authentication", 401)).kind, "definitive");
  assert.equal(getSafeIdentityReviewDecisionFailure(new AdminApiError("raw", "forbidden", 403)).kind, "definitive");
  assert.equal(getSafeIdentityReviewDecisionFailure(new AdminApiError("raw", "not-found", 404)).kind, "conflict");
});

test("shared dialog wires explicit confirmation, same-key retry, stale-scope guard, and reveal cleanup", async () => {
  const dialog = await readFile(new URL("../components/IdentityReviewRevealDialog.tsx", import.meta.url), "utf8");
  const page = await readFile(new URL("../IdentityReview.page.tsx", import.meta.url), "utf8");
  assert.ok(dialog.includes('decisionStage !== "confirming" || !currentPageFreshForDecision()'));
  assert.ok(dialog.includes("decisionLifecycle.current.begin(context)"));
  assert.ok(dialog.includes("lease.markUncertain()"));
  assert.match(dialog, /Thử lại cùng quyết định/);
  assert.ok(dialog.includes("clearRevealForDecision()"));
  assert.ok(dialog.includes("getCurrentScope() === scope"));
  assert.match(page, /disabled={!currentPageFresh}/);
  assert.ok(page.includes("onDecisionConfirmed={handleDecisionConfirmed}"));
  assert.match(page, /chưa tải lại được danh sách/);
  assert.doesNotMatch(dialog, /localStorage|sessionStorage|indexedDB/);
});
