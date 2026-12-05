# Phase 07A.2 — Secure Identity Reveal (IDR-002)

## Execution status

- Workspace `JobFree_Web`; branch `feat/admin-identity-verification`.
- Baseline HEAD `1fa7d7bbc2f5afb515b2bbca70deaa5b8b5a7ff7`. Existing uncommitted Phase 07A.1 work was preserved. No branch switch, stage, commit, push, reset, or stash.
- Backend source: extracted snapshot `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`, without `.git`; no Git HEAD is claimed. Identity Review OpenAPI SHA-256 `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`.
- Manually read skills: Ponytail full, Security Review, API Contract Integration, Frontend Testing, Systematic Debugging, Admin UI Design, Design Taste Frontend, C2C Workflow. Automatic skill activation telemetry is unavailable.

## Backend evidence and discrepancy

IDR-002 is `POST /v1/internal/identity-reviews/{submissionId}/reveal`, capability `verification.review`. Its reason is required and trimmed to 5–300 characters. The envelope contains submissionId, fullName, idNumber as a 12-digit string, dateOfBirth as a date, and trace/generated metadata. The shared API result helper sets `Cache-Control: no-store`. `IdentityReviewService.RevealAsync` writes the StaffAudit event before issuing the downstream command; audit failure fails closed. This is source/contract evidence; no runtime endpoint was called.

Backend source maps a non-pending submission to `IDENTITY_REVIEW_NOT_PENDING`/409, but the IDR-002 OpenAPI response list omits 409. The UI therefore uses generic safe conflict text. Contract reconciliation remains open. The existing single-role limitation and Phase 07A.1 runtime limitations remain unresolved.

## Implementation

- `src/features/identity-review/identity-review.api.ts`: Zod input/response schemas and `createIdentityReviewApi().reveal`; validates UUID/reason before dispatch, makes one request through the existing client, validates the envelope and matching submission ID, and returns only `data`.
- `src/features/identity-review/IdentityReviewRevealDialog.tsx`: shared Admin System/Staff UI; explicit reason and submit; duplicate-submit guard; abortable, scoped request; component-local revealed data; safe errors; explicit hide; deadline-based 60-second UI expiry with visibility recheck.
- `src/features/identity-review/identity-review.reveal.ts`: feature-local expiry, stale-attempt gate and safe error mapper.
- `src/features/identity-review/IdentityReview.page.tsx`: dialog key binds instance to query, refresh version and submission so query/refresh changes discard reveal state.
- `src/features/identity-review/identity-review.reveal.test.mjs`: deterministic synthetic request, validation, mismatch, no-retry, safe-error, stale-scope, deadline and privacy-boundary checks.
- IDR-001 queue remains masked and separate; no revealed fields enter queue/query state. Admin Data still has no Identity Review route.

The 60-second timer is Frontend presentation policy, not Backend expiry or secure memory erasure. Clearing React state cannot guarantee JavaScript heap/DevTools erasure. Cancelling a client request does not prove Backend audit/downstream work was cancelled.

## Validation

- `node --experimental-strip-types --test --test-concurrency=1 --test-reporter=spec`: 115/115 PASS.
- `node --experimental-strip-types --test --test-reporter=spec`: 115/115 PASS.
- `node --experimental-strip-types --test --test-reporter=spec src/stores/auth.store.test.mjs`: 32/32 PASS.
- Focused Identity Review API/reveal/routing suite: 22/22 PASS.
- `npm run build`: PASS, Landing and Admin. Vite emitted existing config-loader and large-chunk advisories.
- Targeted ESLint for changed IDR/Auth test files: PASS after correcting event-handler usage.
- `npm run lint`: 11 existing errors in legacy `src/admin/**`; no IDR lint findings remain.
- `npm ls --depth=0`: PASS; dependencies unchanged.
- `npm audit --json`: BLOCKED; DNS `ENOTFOUND registry.npmjs.org`.
- `git diff --check`: run again after final documentation edits; final result in execution handoff.

## Verification boundary

No live identity reveal, real identity record, deployed Backend request, or authenticated browser session was accessed. Browser/visual/accessibility interaction and actual runtime `no-store`/audit observation are NOT_RUN. Future runtime checks require an explicitly authorized synthetic submission in a safe environment.

## Acceptance disposition

- AC01–AC07: PASS by source/contract inspection and synthetic API tests.
- AC08–AC10: PASS by explicit submit, pending guard and no-retry tests/source.
- AC11–AC12: PASS by abort/scope attempt gates; browser lifecycle NOT_RUN.
- AC13–AC20: PASS by separate local state, cleanup and safe errors; secure heap erasure is not claimed.
- AC21–AC22: PASS by reuse of JobFree Admin controls and IDR-001 queue/route preservation; interactive UI not browser verified.
- AC23: PASS, 115/115 in both runner modes.
- AC24: build and targeted lint PASS; full lint has 11 pre-existing legacy errors.
- AC25–AC27: PASS; restrictions followed and unrelated working-tree content preserved.
- AC28: PASS; IDR-003 and Phase 07A.3 NOT_STARTED.

**STATE: REVIEW_REQUIRED.** Stop for independent review; do not begin IDR-003.

## Revision R1 — lifecycle hardening

| Finding | Root cause and source evidence | Minimal correction | Verification and disposition |
|---|---|---|---|
| P07A2-01 Timer lifecycle | `updateDeadline` scheduled on every visibility event without cancelling the previous handle; callbacks lacked an instance generation. | Feature-local timer owns one handle, cancels before rescheduling, checks generation/deadline, and clears on hide, expiry, and unmount. Visibility rechecks the same fixed deadline. Countdown is no longer an assertive/repeated live announcement. | Deterministic fake-scheduler coverage exercises repeated reschedule, stale callback, clear, and new deadline. PASS; no browser visibility test. |
| P07A2-02 Submission binding | The old helper compared the same `item.submissionId` value twice. The parent already keys the dialog by authorization scope, query, request revision and submission; close/change unmounts it. | Removed the tautological ID comparison. A per-dialog attempt lifecycle blocks duplicates, aborts/invalidate on hide and unmount, and rejects completion after invalidation/scope change. API schema still validates returned submissionId. | Synthetic lifecycle tests cover duplicate attempt, changed scope/session/principal, capability loss, close/reopen and superseded completion. Parent-key binding is source-asserted because there is no component test harness. PASS with that boundary. |
| P07A2-03 Stale queue data | Page identity used only the query key, so A→B→A could reuse an old response; same-query refresh left row actions enabled. | Added monotonically increasing request revision on filters, refresh and cursor navigation. Matching old masked rows may remain visible, but row actions and cursor controls remain disabled until the current revision succeeds. Selected detail and dialog key include revision; lifecycle rejects obsolete network results. Refresh failure keeps only masked stale rows and presents the error. | Helper tests cover A→B→A and stale/fresh revision states; source wiring checks row action, pagination and dialog key. Existing request-lifecycle tests cover obsolete completion. PASS by unit/source; no browser E2E. |
| P07A2-04 Submission state | Backend `RevealAsync` delegates to the downstream reveal command; shared `Ensure` maps a returned `IDENTITY_REVIEW_NOT_PENDING` to HTTP 409. The API response list for IDR-002 does not document 409; the downstream requirements file lists reveal request/response but does not specify its state-error behavior. | Frontend only offers and dispatches reveal when the current masked row is `pending_review`; approved/rejected records remain masked-only. Defensive pre-dispatch guard repeats this rule. A 409 maps to safe Vietnamese conflict text and a refresh action; no retry. | Status predicate tests and source wiring checks PASS. Backend final authority remains. Whether downstream reveal itself rejects non-pending states is NOT independently confirmed; OpenAPI 409 gap remains open. |
| P07A2-05 Trace ID privacy | The previous broad pattern accepted arbitrary short alphanumeric identifiers. Backend `CorrelationExtensions` creates `TraceIdentifier` from W3C `ActivityTraceId.ToString()` or `ActivityTraceId.CreateRandom().ToString()`. | Keep a trace ID only when it matches exactly 32 lowercase hexadecimal characters. Identity-like 12-digit values and arbitrary strings are omitted. Raw bodies/messages/parser details remain hidden. | Synthetic tests cover valid server format and rejection of identity-like and malformed values. PASS. |
| P07A2-06 Behavioral coverage | R0 mostly tested service/helper arithmetic and source patterns, not lifecycle transitions. No React component test harness is configured. | Added a small feature-local attempt lifecycle and timer used by the dialog, plus request-revision freshness helper used by the queue. No dependency/controller framework added. | Deterministic tests cover duplicate, abort/invalidation, same submission reopen, changed authorization scope, out-of-order response, one timer/stale callback, A→B→A, reveal status and no retry. UI wiring remains source-checked, not browser-tested. PASS within existing Node-only infrastructure. |

Backend state boundary: the local service does not inspect the queue row’s status before calling the reveal command. Its generic reply mapper translates `IDENTITY_REVIEW_NOT_PENDING` if returned. The available downstream requirements specify that error for decision, not explicitly for reveal. Therefore the UI restriction prevents stale/known completed-row reveal, but Backend/downstream state enforcement for reveal remains unverified. The IDR-002 OpenAPI also omits 409; do not treat IDR-003’s documented 409 as IDR-002 contract coverage.

R1 preserves verified AUTH-002 scope and portal guards, IDR-001 masked queue, shared Admin client, local-only reveal data and no automatic replay. Manual hide, expiry, request cancellation, close/unmount, refresh/query/submission changes and auth-scope invalidation clear or discard the visible component state. These controls do not guarantee physical browser-memory erasure or cancellation of server-side audit/processing.

## Revision R1 verification results

- Focused Identity Review API/reveal/routing regression: `node --experimental-strip-types --test --test-reporter=spec src/features/identity-review/identity-review.api.test.mjs src/features/identity-review/identity-review.reveal.test.mjs src/routes/identity-review-routing.test.mjs` — 26/26 PASS.
- Full regression, serialized: `node --experimental-strip-types --test --test-concurrency=1 --test-reporter=spec` — 119/119 PASS.
- Full regression, default concurrency: `node --experimental-strip-types --test --test-reporter=spec` — 119/119 PASS.
- The full regression includes Auth tests; the exact same-account session replacement test also passed 1/1 separately.
- `npm run build`: PASS for Landing and Admin. Existing Vite config-loader and large-chunk advisories remain.
- Targeted ESLint for the six changed Identity Review source/test files: PASS.
- `npm run lint`: FAIL with 11 legacy errors across seven existing `src/admin/**` files; no changed Identity Review files are among them. No unrelated lint cleanup was made.
- `git diff --check`: PASS (only Git LF-to-CRLF working-tree notices). CSV inventory structures parsed; TEST_MATRIX has 465 rows and no duplicate TestId. Six R1 cases are present.
- `npm audit --json`: BLOCKED by registry DNS resolution (`ENOTFOUND registry.npmjs.org`). `npm ls --depth=0`: PASS; dependencies and lockfiles unchanged.
- Browser/component E2E, live Identity Review calls, and deployed Backend/audit observation: NOT_RUN; no authorized synthetic runtime was available.

Source and deterministic tests cover local timer/attempt/revision behavior; they do not establish React/browser scheduling or downstream status enforcement. Independent review is requested.
