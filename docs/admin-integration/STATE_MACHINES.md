# State Machine Audit

## Current source-backed state

No job, assignment, payment, refund, payout, verification, incident or account-transition command endpoint is registered in audited `develop`. The current source exposes dashboard reads and worker-availability snapshot/SSE. Therefore this audit does not claim operational state-transition support.

## Contract/model reference

The active supporting canonical data model and `docs/API-CONTRACT_v2.md` define separate domain states and command preconditions. Future phase tasks must preserve independent state machines for Job, Offer/Assignment, Worker eligibility, Verification, Incident/Case, Payment, Refund, Payout, Closing, Approval and Account/Session. Capture allowed actor, precondition, version/concurrency, idempotency, audit, terminal/unknown state and recovery per transition from the owning contract; never infer a transition from a UI button or combine separate statuses.

## Known gates

- Contract-only endpoints cannot be tested as runtime transitions.
- Payment completion, provider confirmation, fund release and Worker payout remain distinct states; UNKNOWN outcome requires inquiry of the original command, not a duplicate command.
- Maker/checker and self-approval restrictions are contract/product rules, not proven by the currently registered routes.
- RT-002 reconnect currently sends a fresh snapshot rather than replaying missed events per `docs/api-checklist.md`; validate against approved realtime contract.
