# State Machine Audit

## Current source-backed state

No Job, assignment, payment, refund, payout, incident or account-transition command endpoint is registered in the audited snapshot. Identity Review is a source-backed exception: the decision route is registered, but its live/deployed behavior is not verified.

## Identity Review decision (IDR-003)

The Frontend permits a decision only for a successfully loaded, current `pending_review` row in the existing verified `verification.review` authorization scope. The user chooses approve/reject, validates the reason, reviews a masked-only confirmation summary, and explicitly confirms. The request includes only `submissionId`, `decision`, optional normalized `reason`, and a UUID `Idempotency-Key`.

```mermaid
stateDiagram-v2
    [*] --> pending_review
    pending_review --> decision_confirming: explicit user confirmation
    decision_confirming --> decision_submitting: verified current scope
    decision_submitting --> approved: validated 200 status matches approve
    decision_submitting --> rejected: validated 200 status matches reject
    decision_submitting --> uncertain: timeout/network/5xx/malformed success
    uncertain --> decision_submitting: explicit same-intent retry, same key
    decision_submitting --> reconcile: 409/404 or stale authorization
    reconcile --> pending_review: refreshed queue reports pending
    reconcile --> approved: refreshed queue reports approved
    reconcile --> rejected: refreshed queue reports rejected
    decision_submitting --> pending_review: definitive validation rejection
```

The diagram describes Frontend control states and the Backend response contract, not a guarantee that a downstream operation is exactly-once. Backend source validates a pending expected state, audits before sending the command, and forwards the same idempotency key to the downstream command payload. The downstream implementation and durable replay behavior are not available in this snapshot. A 503/timeout may follow a command that was already accepted; the Frontend preserves the attempt/key only while the dialog stays mounted and allows an explicit same-intent retry. Changing the decision/reason is blocked while uncertain. Refresh/reopen discards the in-memory key, reloads queue state, and does not establish whether prior downstream work completed if the refreshed row remains pending.

On confirmed 200, the Frontend closes the dialog, clears local reason/reveal state, and refreshes the queue without optimistic row/count updates. If refresh fails, the UI reports the decision as confirmed and the list refresh as failed separately.

## Contract/model reference

The active supporting canonical data model and `docs/API-CONTRACT_v2.md` define separate domain states and command preconditions. Future phase tasks must preserve independent state machines for Job, Offer/Assignment, Worker eligibility, Verification, Incident/Case, Payment, Refund, Payout, Closing, Approval and Account/Session. Capture allowed actor, precondition, version/concurrency, idempotency, audit, terminal/unknown state and recovery per transition from the owning contract; never infer a transition from a UI button or combine separate statuses.

## Known gates

- Contract-only endpoints cannot be tested as runtime transitions.
- Payment completion, provider confirmation, fund release and Worker payout remain distinct states; UNKNOWN outcome requires inquiry of the original command, not a duplicate command.
- Maker/checker and self-approval restrictions are contract/product rules, not proven by the currently registered routes.
- RT-002 reconnect currently sends a fresh snapshot rather than replaying missed events per `docs/api-checklist.md`; validate against approved realtime contract.
