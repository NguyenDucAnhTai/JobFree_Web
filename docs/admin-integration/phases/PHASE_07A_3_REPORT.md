# Phase 07A.3 — Identity Review Decision Integration

## Execution record

- Task: `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P07A_3`, revision R0.
- Workspace branch: `feat/admin-identity-verification`.
- Frontend baseline HEAD: `1fa7d7bbc2f5afb515b2bbca70deaa5b8b5a7ff7`. Existing working-tree changes were preserved; no checkout, stage, commit, push, reset, or stash was performed.
- Backend source: extracted directory `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`; no `.git` metadata is present, so no source Git HEAD is claimed.
- Identity Review OpenAPI SHA-256: `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`.
- Applicable skills were manually read: Ponytail full, API Contract Integration, Security Review, Frontend Testing, Systematic Debugging, Admin UI Design, Design Taste Frontend, and C2C Workflow. Runtime activation telemetry is unavailable.

## Contract and Backend evidence

IDR-003 is `POST /v1/internal/identity-reviews/{submissionId}/decision`, protected by `verification.review`. The path submission ID and required `Idempotency-Key` are UUIDs; the Backend header filter requires one canonical hyphenated, non-empty UUID. The request decision is `approve|reject`. Approval reason may be omitted or null; rejection requires a reason. Backend validation trims supplied reasons and accepts 5–300 characters. The response envelope requires submissionId, status (`approved|rejected`), traceId, and generatedAt.

Inspected source:

- `IdentityReviewEndpoints.MapIdentityReviews`: route, capability, idempotency and request validation.
- `IdentityReviewDecisionRequestValidator`: exact reason and decision validation.
- `IdentityReviewService.DecideAsync`: records the StaffAudit request before sending the downstream command, includes expectedStatus `pending_review`, and forwards the same idempotency key in the command and payload.
- `RabbitMqClientBackendCommandService`: creates a new RabbitMQ correlation command ID per HTTP attempt and includes the supplied idempotency key in the command envelope.
- `IdentityReviewEndpointsTests`: synthetic endpoint coverage for approve/reject, audit ordering, request validation, conflict codes and a silent downstream dependency.

Audit failure prevents command dispatch. The audit outcome `requested` identifies an attempt and does not prove the downstream decision completed. The external Client Backend command consumer is not available in this snapshot; durable deduplication, response replay and exactly-once processing are therefore not claimed. Runtime behavior is unverified.

## Frontend implementation

- `src/features/identity-review/identity-review.api.ts`: typed IDR-003 request, exact POST, UUID header, conditional reason validation, envelope parsing, response-submission binding and status-to-decision matching. Invalid successful responses produce a safe `invalid-response` so the UI treats the outcome as uncertain.
- `src/features/identity-review/identity-review.decision.ts`: in-memory attempt lifecycle bound to actor, auth subject, session, submission, decision, normalized reason and key. It blocks duplicate in-flight attempts, rejects changed intent after uncertainty, preserves the key for explicit same-intent retry, and maps failures to safe user messages.
- `src/features/identity-review/IdentityReviewRevealDialog.tsx`: shared Admin System/Staff flow, approval/rejection selection, form validation, masked-only confirmation, explicit submit, reveal cleanup, stale-scope checks and retry/reconciliation states. No nested confirmation modal was added.
- `src/features/identity-review/IdentityReview.page.tsx`: current page freshness gates row actions; confirmed decisions close the dialog and increment the queue request revision. No optimistic row or count update occurs. Queue refresh outcome is displayed separately from the confirmed decision.
- `src/features/identity-review/identity-review.api.test.mjs` and `identity-review.decision.test.mjs`: synthetic API and attempt lifecycle coverage.

The key is created with browser `crypto.randomUUID()` only after final confirmation. The same active logical attempt reuses that key only after an explicit retry when the outcome is uncertain. The dialog does not permit editing or changing intent while uncertain. Closing after uncertainty/conflict triggers a queue reload before the row can be opened again. Navigating away/unmounting clears local attempt and reason state; aborting the HTTP request does not establish server rollback.

Only `submissionId`, `decision`, optional normalized `reason`, and the idempotency header are sent. Full name, ID number, date of birth, and revealed identity fields are excluded. No decision reason or key is persisted, logged, or sent to analytics.

## Verification

The focused Identity Review API/reveal/decision/routing suite passed **40/40**. New R0 coverage contributes **14 tests**: six API tests, seven decision lifecycle/error tests, and one UI wiring/privacy boundary test. The full sequential Node regression passed **133/133** (exit 0), including the existing Authentication suite. `git diff --check` passed (exit 0); no files were staged.

The full Auth suite passed **32/32** in the full regression (and the focused session-replacement test had passed 1/1 in prior verification). `npm run build` completed with exit 0 for the Landing and Admin builds. Focused ESLint on the four changed Identity Review implementation files completed with exit 0. Full `npm run lint` exited 1, but this run yielded no diagnostic text; the repository has a documented pre-existing baseline of 11 lint errors in seven unchanged legacy `src/admin/**` files, so the full lint failure is not attributed to this change without fresh diagnostics. The `TEST_MATRIX.csv` was parsed with PowerShell `Import-Csv`: 479 data rows, 14 P07A3 rows, no duplicate TestId and no missing required fields. `git diff --check` passed. The earlier `npm audit --json` could not reach `registry.npmjs.org` (`ENOTFOUND`); dependency audit is **BLOCKED** by registry DNS. No dependency tree changes were made.

No component browser test harness was available. No authenticated browser session, live API, live reveal, real identity record, or decision mutation was used.

## Open limitations

- Downstream idempotency-key deduplication and durable response replay are not verified; no exactly-once guarantee is made.
- Deployed IDR-001/002/003 behavior, authenticated browser interactions, focus/keyboard behavior, and audit runtime are NOT_RUN.
- Backend multiple-role and endpoint resource-scope enforcement findings remain open.
- IDR-002's source-mapped 409 remains absent from the IDR-002 OpenAPI response list; downstream reveal state rejection is unverified.
- Dependency audit may be blocked by registry DNS; existing legacy lint errors are recorded separately.
- Phase 07A.4 remains NOT_STARTED.

## Manual verification for a future authorized synthetic record

1. Use an explicitly authorized non-production environment and a synthetic pending submission only.
2. Sign in through the existing product login as an already authorized Admin System or Staff principal with `verification.review`.
3. Open the Identity Review queue and wait for the current list request to succeed.
4. Open a synthetic pending row, choose approve or reject, enter a valid reason for rejection, and review the masked confirmation.
5. Confirm once. Inspect that one IDR-003 request contains the submission ID, decision, optional normalized reason, and a UUID Idempotency-Key, with no identity fields.
6. For an intentionally simulated timeout/503, verify there is no automatic replay; use the explicit same-decision retry and confirm that the key and payload remain identical.
7. Simulate a conflict and refresh the queue. Confirm that processed rows are not actionable.
8. Confirm the successful API response status/submission match, and separately test the case where the decision succeeds but queue refresh fails.
9. Inspect Backend audit only through an approved test procedure; distinguish an audit `requested` entry from the final downstream result.
