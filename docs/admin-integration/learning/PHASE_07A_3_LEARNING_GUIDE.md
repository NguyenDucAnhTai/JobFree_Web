# Phase 07A.3 Learning Guide — Identity Review Decision

This guide describes the implemented Frontend and inspected Backend snapshot. Tests use synthetic values only. It does not claim live API behavior, downstream exactly-once processing, or a decision against a real identity submission.

## What was implemented

The existing shared Identity Review detail dialog now supports an explicit approve/reject workflow. The reviewer selects a decision, enters a reason when required, reviews a masked-only summary, and explicitly confirms. The existing shared Admin API client sends IDR-003. Request and response are validated. Uncertain results keep an in-memory attempt and key for a user-initiated retry with the same intent. The masked queue is reloaded after a confirmed decision.

No dependency, global store, portal route, or Authentication flow was added.

## Architecture

```mermaid
flowchart LR
  Queue[IdentityReview.page.tsx<br/>fresh masked row] --> Dialog[IdentityReviewRevealDialog.tsx<br/>edit and confirm]
  Dialog --> Life[identity-review.decision.ts<br/>attempt and retry policy]
  Dialog --> API[identityReviewApi.decide]
  API --> Client[Existing Admin API client]
  Client --> Endpoint[IDR-003 Endpoint]
  Endpoint --> Guard[verification.review and UUID key validation]
  Guard --> Service[IdentityReviewService.DecideAsync]
  Service --> Audit[StaffAudit request event]
  Service --> Downstream[Client Backend command]
  Endpoint --> Envelope[200 data and meta]
  Envelope --> API
  API --> Dialog
  Dialog -->|confirmed success| Refresh[New IDR-001 request revision]
```

## Request sequence

```mermaid
sequenceDiagram
  actor Reviewer
  participant Dialog as IdentityReviewRevealDialog
  participant Life as Decision lifecycle
  participant API as identityReviewApi
  participant Client as Shared Admin API client
  participant BE as IDR-003 Backend
  participant Audit as StaffAudit
  participant CB as Client Backend
  Reviewer->>Dialog: Select decision and enter reason
  Dialog->>Dialog: Validate; clear temporary reveal
  Reviewer->>Dialog: Review masked summary and confirm
  Dialog->>Life: begin(actor/session/submission/intent)
  Life-->>Dialog: UUID key and abort signal
  Dialog->>API: decide(submissionId, payload, key, signal)
  API->>API: Validate request
  API->>Client: POST with Idempotency-Key
  Client->>BE: Authenticated request
  BE->>BE: Check capability and request
  BE->>Audit: Record requested attempt
  BE->>CB: Forward command and same key
  CB-->>BE: Command outcome
  BE-->>API: Success envelope or Problem Details
  API->>API: Match submission and result status
  API-->>Dialog: Confirmed result or safe error
  Dialog->>Dialog: Clear local state and close
  Dialog-->>Queue: Notify confirmed result
  Queue->>API: Refresh masked list
```

The audit is written before the downstream command. It records that a request was made; it does not prove downstream success. The downstream consumer is outside the inspected snapshot.

## Important implementation files

### API contract boundary

File: src/features/identity-review/identity-review.api.ts  
Entry: createIdentityReviewApi().decide

Representative request:

```ts
client.request("POST", "identity-reviews/" + id.data + "/decision", {
  data: decision.data,
  headers: { "Idempotency-Key": key.data },
  signal,
});
```

The method validates the submission UUID, decision and conditional reason, requires a non-empty UUID key, sends the relative route through the shared Admin client, validates the success envelope, and matches response submissionId/status to the requested intent.

Practical use: feature callers supply a validated intent and its current key. They do not retrieve tokens or create another HTTP client.

Concepts: trust-boundary validation, explicit commands, least privilege and response correlation.

### Key and attempt lifecycle

File: src/features/identity-review/identity-review.decision.ts  
Functions: createIdentityReviewDecisionLifecycle, sameIdentityReviewDecisionIntent

Representative guard:

```ts
if (activeRequest) return null;
if (attempt && (status !== "uncertain" || !sameIdentityReviewDecisionIntent(attempt, context))) return null;
```

The first final confirmation creates a key. An in-flight duplicate is blocked. After an uncertain result, a retry is permitted only when actor, auth subject, session, submission, decision, and normalized reason match; it reuses the same key. A changed intent cannot replace an unresolved attempt.

Practical use: call begin only after explicit confirmation. Mark uncertain only when the request may have been dispatched but no confirmed result arrived. Do not generate a replacement key for a timeout.

Concepts: idempotency, state machines, concurrency control and immutable intent.

### Dialog and confirmation

File: src/features/identity-review/IdentityReviewRevealDialog.tsx  
Component: IdentityReviewRevealDialog  
Functions: beginDecisionEditing, confirmDecision, retryUncertainDecision

React Hook Form and Zod trim the reason and validate 5–300 characters when supplied; rejection requires a reason, while approval may omit one. The confirmation step shows only masked account and ID information. The decision path clears revealed data, timer and reveal attempt before confirmation.

Practical use: selection controls choose an intent but do not call the API; only the final confirmation handler begins the decision lifecycle.

Concepts: explicit confirmation, separation of presentation from transport and sensitive-state minimization.

### Fresh queue and refresh

File: src/features/identity-review/IdentityReview.page.tsx  
Function: handleDecisionConfirmed; currentPageFresh request-revision gate

Row actions are available only while the current query and request revision match a successful page. A confirmed response closes the dialog and advances the request revision. The page does not optimistically change a row or count. It distinguishes confirmed decision success from a later queue-refresh failure.

Practical use: after conflict, refresh before a new decision. Closing an uncertain dialog triggers a queue reload; reopening the route also loads the queue.

Concepts: stale-response prevention, read-after-command reconciliation and avoiding optimistic updates for sensitive actions.

## Failure handling

File: src/features/identity-review/identity-review.decision.ts  
Function: getSafeIdentityReviewDecisionFailure

The mapper returns static Vietnamese messages; it does not render raw response bodies or exception messages.

- Validation/auth/permission rejection: no automatic replay.
- Not found or 409 conflict: require queue reconciliation.
- Timeout/network/5xx/malformed success/dependency failure: outcome is uncertain. Keep the attempt while the dialog remains active; offer only explicit same-intent retry or refresh.
- Rate limiting: keep the same intent/key and require a deliberate retry after waiting.

Aborting a browser request does not prove Backend/downstream work stopped. Leaving the dialog clears in-memory attempt and reason state and reloads the queue. A refreshed pending row cannot prove that delayed downstream work will not complete later.

## Backend evidence and boundaries

Inspected files in the extracted jobfree-admin-develop source:

- src/JobFreeAdmin.Api/Endpoints/Verification/IdentityReviewEndpoints.cs
- src/JobFreeAdmin.Application/Services/IdentityReviewServices/IdentityReviewService.cs
- src/JobFreeAdmin.Application/Validators/IdentityReviewValidators/IdentityReviewDecisionRequestValidator.cs
- src/JobFreeAdmin.Infrastructure/ExternalServices/ClientBackend/RabbitMqClientBackendCommandService.cs
- tests/JobFreeAdmin.Api.Tests/Endpoints/Verification/IdentityReviewEndpointsTests.cs

The endpoint checks verification.review and validates one canonical UUID key. The service records StaffAudit before sending a decision command; audit failure prevents dispatch. It forwards the key to the downstream command payload. The RabbitMQ transport creates a new correlation command ID for each HTTP attempt, so downstream idempotency handling is necessary for duplicate suppression. The downstream consumer and deployed behavior were not available; exactly-once behavior is not claimed.

## End-to-end integration walkthrough

1. Compare the Identity Review OpenAPI operation with route, validator, service and tests.
2. Keep request/response schemas in the feature API module.
3. Reuse the current Admin API client for authentication, origin, timeout and cancellation.
4. Gate controls on a fresh pending row and verified capability context.
5. Validate and normalize decision and reason before final confirmation.
6. Generate the idempotency UUID only when final confirmation is clicked.
7. Send only decision fields and the key; validate response envelope, submission ID and status.
8. For uncertain results, preserve the same intent/key for an explicit retry or refresh.
9. On matched success, clear local sensitive state, close the dialog and refresh the list.
10. Use only an authorized synthetic environment for future runtime checks.

## Implemented vs unverified

Implemented and locally tested: request validation, response binding, confirmation UI, in-memory attempt lifecycle, explicit same-key retry, stale-scope cleanup, masked queue refresh and safe error mapping.

Backend source inspected but not runtime verified: capability, UUID header validation, reason validation, audit-before-command and key forwarding.

Not verified: deployed API, authenticated browser interaction, downstream durable replay/deduplication, exactly-once semantics, live audit, and any decision on a real submission.

## Exercises

1. Test rejection of a nil UUID key before transport.
2. Supply an approved status in response to a reject request and explain why the outcome is uncertain.
3. Trace a timeout and same-key retry; list every field that must remain unchanged.
4. Explain the UI response to a 409 IDENTITY_REVIEW_NOT_PENDING.
5. Explain why queue-refresh failure after a matched 200 is not a failed decision.

## Technical review questions

1. Why create the key at final confirmation rather than when the form opens?
2. Why does an uncertain retry retain the same key?
3. Which fields bind one logical attempt?
4. Why does a malformed 200 not prove the decision failed?
5. What does Backend audit requested mean?
6. Why is the list not optimistically changed?
7. What occurs if the reviewer closes the dialog after a timeout?
8. Does abort prove a RabbitMQ command was not handled?
9. Why keep a Frontend pending-row guard if Backend checks expectedStatus?
10. What source evidence is needed to claim downstream deduplication?

## Suggested answers

1. Opening/editing is not a mutation intent; only explicit confirmation authorizes a key and request.
2. The contract/downstream can recognize a retry of the same logical command without creating a new command identity.
3. Actor, auth subject, session, submission ID, decision, normalized reason and idempotency key.
4. The command may have completed even though the client cannot validate the response.
5. An attempt was recorded before command dispatch; it is not proof of downstream success.
6. Backend is authoritative; an unknown or rejected command must not be presented as success.
7. Local attempt/reason/reveal state is cleared and the queue reloads. A pending row still cannot prove delayed downstream work will not complete.
8. No. The request may already have reached Backend or downstream.
9. It hides actions on stale/processed rows; Backend remains authoritative.
10. Inspect/test downstream key scope, payload fingerprint, durable storage, replay response, concurrency, restart behavior and retention.
