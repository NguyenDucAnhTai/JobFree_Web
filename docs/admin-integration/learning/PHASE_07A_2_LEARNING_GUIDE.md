# Phase 07A.2 Learning Guide — Secure Identity Reveal

This guide describes the implemented Frontend behavior and separates it from Backend guarantees. Tests use synthetic data only. Do not put real identity information into fixtures, logs, screenshots, or documentation.

## Flow

`IdentityReview.page.tsx` renders one shared detail dialog for Admin System and Staff. The user enters a reason and explicitly submits. The API feature sends one request through the existing Admin client. Backend checks capability, writes an audit record, then requests reveal data. Frontend validates the response and keeps it in dialog-local state until hide, expiry, scope change, or unmount.

```mermaid
sequenceDiagram
  actor User
  participant Dialog as IdentityReviewRevealDialog
  participant Feature as identityReviewApi
  participant Client as Shared Admin API client
  participant BE as IdentityReviewService
  participant Audit as StaffAudit
  participant Downstream as Reveal command
  User->>Dialog: Enter purpose and submit
  Dialog->>Dialog: Validate scope and block duplicate submit
  Dialog->>Feature: reveal(submissionId, reason, AbortSignal)
  Feature->>Feature: Validate request before dispatch
  Feature->>Client: One POST with reason
  Client->>BE: Authenticated API request
  BE->>BE: Verify verification.review
  BE->>Audit: Write reveal audit event
  Audit-->>BE: Audit committed
  BE->>Downstream: Request reveal
  Downstream-->>BE: Reveal result
  BE-->>Client: no-store response envelope
  Client-->>Feature: Response body
  Feature->>Feature: Validate fields and submissionId
  Feature-->>Dialog: Validated data only
  Dialog->>Dialog: Keep local state until hide/deadline/scope cleanup
```

Audit-before-command and `no-store` are source findings, not live observations. Aborting the browser request does not prove server work was cancelled.

## Implemented components

### API contract and validation

File: `src/features/identity-review/identity-review.api.ts`
Entry: `createIdentityReviewApi().reveal`

The feature validates UUID and trimmed reason before transport, sends `POST` through the existing client with an `AbortSignal`, parses the success envelope using Zod, verifies that the returned submission ID matches the requested item, and discards malformed responses behind a safe generic error. It does not read tokens directly, retry, add a global idempotency header, or globally unwrap transport bodies.

**Concepts:** trust-boundary validation, contract types, least privilege, fail-closed parsing.

### Dialog and lifecycle

File: `src/features/identity-review/IdentityReviewRevealDialog.tsx`
Component: `IdentityReviewRevealDialog`; submit operation: `reveal`

The form trims and validates a 5–300 character purpose. A pending guard blocks duplicate requests. The attempt is tied to current authorization scope and submission, and carries an abort signal. The dialog is keyed to query, refresh version and submission, so replacement unmounts the old instance and drops its local reveal data.

Example user journey: open masked details → choose to enter a reason → enter a work purpose → press “Xem thông tin đầy đủ”. Reveal never occurs on row selection or dialog open.

**Concepts:** explicit side effects, cancellation, race prevention, scoped state.

### Temporary state and safe errors

File: `src/features/identity-review/identity-review.reveal.ts`
Functions: `getIdentityRevealRemainingMs`, `createIdentityRevealAttemptLifecycle`, `createIdentityRevealTimer`, `getSafeIdentityRevealFailure`

The response stays separate from the masked queue and is held only in component state while visible. An explicit hide clears it; a deadline hides it after 60 seconds, with a visibility check when a background tab becomes active. Errors retain only a safe Vietnamese category and syntax-allowlisted trace ID.

This is not secure memory erasure: React cannot guarantee erasure from JavaScript heap, browser internals, or DevTools. Backend authorization, audit and cache policy remain authoritative.

**Concepts:** data minimization, bounded display, safe error projection, defense in depth.

### Route and queue reuse

File: `src/features/identity-review/IdentityReview.page.tsx`

Admin System and Staff use one guarded feature module. Admin Data has no Identity Review route. The queue remains masked; reveal values never mutate the list item or query cache.

**Concepts:** single ownership, separation of read model and sensitive response.

## End-to-end integration walkthrough

1. Compare the OpenAPI contract with Backend route/service implementation; record discrepancies.
2. Define input and response schemas in the feature API module.
3. Validate request identifiers and reason before dispatch.
4. Send one request through the existing authenticated API client with the dialog signal.
5. Validate the response envelope and record identity.
6. Keep only validated response data in component-local state, outside query/persisted stores.
7. Tie attempt to auth/session/capability/dialog/submission; abort on close and ignore stale responses.
8. Add explicit hide and deadline cleanup without claiming secure memory erasure.
9. Convert failures to safe messages; never show raw body/parser errors.
10. Test with synthetic data. Only perform later runtime validation with explicit authorization for a synthetic submission.

## Contract discrepancy

Backend source maps a non-pending submission to `IDENTITY_REVIEW_NOT_PENDING`/409, but IDR-002 OpenAPI omits 409. The UI uses generic conflict text until the contract is reconciled.

## Implemented, future, and unverified

- **Implemented:** one explicit IDR-002 POST; request/response validation; shared Admin client; reason form; duplicate prevention; cancellation/stale-result protection; local display state; hide/expiry; safe errors; preserved IDR-001 queue.
- **Backend source behavior:** capability enforcement, audit-before-command, fail-closed audit, no-store helper.
- **Not implemented:** IDR-003 decision, auth lifecycle changes, direct downstream/database calls, document images/OCR, retry, persistence, export or clipboard.
- **Not verified:** deployed endpoint, actual response header, runtime audit, authenticated browser flow, visual/focus interactions. No real identity data was accessed.

## Exercises

1. Add a synthetic test proving an invalid submission UUID never calls the adapter.
2. Use a deferred promise to prove closing a dialog prevents a late response from appearing.
3. Test a valid envelope with the wrong submission ID and assert only a generic error is retained.
4. Compare a future endpoint’s OpenAPI and Backend source; record discrepancies before changing DTOs.
5. Write a manual hide/expiry test plan using only a synthetic Backend submission, without capturing identity values.

## Review questions

1. Why is reveal data separate from the queue item?
2. Why validate both request and response?
3. Why does abort not prove Backend work stopped?
4. Why is 60-second expiry not secure erasure?
5. Why is automatic retry unsuitable?
6. What prevents submission A’s response showing in B?
7. Why discard raw error bodies?
8. Which layer checks capability and writes audit?
9. What does the undocumented 409 mean for consumers?
10. Why is no Idempotency-Key sent for IDR-002?

## Suggested answers

1. To prevent full identity from entering shared queue/cache and to retain masked semantics.
2. Requests are untrusted; responses may be malformed or for a different record.
3. The request may already have reached server/downstream before cancellation.
4. Clearing React state does not promise physical erasure from browser or JS memory.
5. Reveal is a sensitive audited read; replay may create another access event and must be user initiated.
6. Submission-keyed dialog, abort signal, attempt identity and pre/post scope checks.
7. Bodies may contain identity or sensitive diagnostics; show only safe categories and allowlisted trace IDs.
8. Backend authorization and service/audit implementation.
9. Consumers cannot rely on the status until the OpenAPI contract documents it.
10. Verified IDR-002 contract does not require it; the decision operation has separate idempotency semantics.

## Revision R1 lifecycle notes

The dialog now uses `createIdentityRevealAttemptLifecycle()` from `identity-review.reveal.ts`. Each mounted dialog owns its attempts. `begin` returns no attempt if another is pending, and `invalidate` aborts the active signal and advances its generation. The parent key includes authorization scope, query, request revision and submission ID. This makes submission binding come from a real keyed component lifetime rather than comparing a value to itself. The API still checks that the response submission ID matches the request.

`createIdentityRevealTimer()` owns at most one scheduled handle. `schedule` cancels the previous handle and wraps callbacks with a generation check; `clear` invalidates callbacks even if a cleared callback was already queued. The component keeps an absolute deadline and visibility changes reschedule against that same deadline. No visibility event extends the 60-second UI policy. The Node tests use a deterministic fake scheduler to run cancelled callbacks intentionally and verify they have no effect. This exercises the timer used by the component, but does not replace browser visibility/focus testing.

The queue stores an increasing `requestRevision` for refresh, filter and cursor transitions. A page is actionable only if its query key and revision match the current request revision. Old masked rows may remain visible for continuity, including when a refresh fails, but detail buttons and cursor navigation are disabled. The selected dialog is keyed by scope/query/revision/submission and is cleared immediately when its context changes. The request lifecycle separately aborts obsolete fetches and rejects late responses. Tests cover the revision predicate and source wiring; no mounted React component harness is installed, so interactive queue behavior is not browser-tested.

Only `pending_review` items show the reason/reveal path. Approved and rejected rows remain viewable only in masked form and offer a queue refresh. A 409 shows safe conflict text and a refresh action; the request is never retried automatically. Backend `RevealAsync` delegates state validation to its downstream command and maps `IDENTITY_REVIEW_NOT_PENDING` when returned. The available downstream requirement documents this error for decision but does not explicitly state reveal behavior, and IDR-002 OpenAPI omits 409. The Frontend restriction is therefore a stale-row/UI guard; it is not a replacement for Backend state enforcement.

Backend correlation middleware forms trace IDs with W3C `ActivityTraceId.ToString()`, yielding 32 lowercase hex characters. The reveal mapper now accepts only that exact format. Other strings, including synthetic 12-digit identity-like values, are omitted. This contract/source validation does not authorize exposing raw error bodies.

R1 synthetic coverage supplements R0 API tests: duplicate and cancelled attempts, same-submission reopen, session/principal/capability scope change, out-of-order response, repeated timer reschedule/stale callback/clear/new reveal deadline, A→B→A page revision, non-pending status guard, safe 409 refresh and strict trace format. React component and browser integration remain NOT_RUN.
