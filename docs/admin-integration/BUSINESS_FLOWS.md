# Business Flows

The following flows distinguish current executable backend evidence from contract-only intent. Current route implementation contains dashboard reads and worker-availability snapshot/stream only.

## Current source-backed flows

1. **System dashboard read:** client → authenticated `/v1/internal` session policy → `operations.dashboard.read` filter → request validation → dashboard service → configured read-model/query dependency → API envelope. Six independent GET operations AN-020…AN-025. Runtime/data-source availability is not verified.
2. **Worker availability:** client → same authentication/capability chain → snapshot or SSE stream RT-001/RT-002 → availability service → configured client query/RabbitMQ path. Contract reconnect semantics have a documented gap; no runtime check was run.
3. **Identity Review:** masked queue IDR-001 → optional audited reveal IDR-002 → explicit approve/reject command IDR-003. All three are capability-protected by `verification.review`; the Frontend uses one shared guarded page/dialog for Admin System and Staff. IDR-003 requires a UUID `Idempotency-Key`, validates its response against submission and requested status, and retries only after explicit user action with the same key when the outcome is uncertain. Backend source writes StaffAudit before sending the downstream command; this records a request attempt, not proof that the downstream decision succeeded. No live request or decision was made. Downstream durable de-duplication and deployed behavior remain unverified.
4. **Health:** anonymous `/health/live` and `/health/ready`; readiness reports dependency status and may return 503. Backend-only, not an Admin UI feature.

## Planned contract-only flows

Jobs/assignment, cases, other user/PII, finance/refund/payout/closing, catalog, IAM/config, audit, exports and notifications are described in `docs/API-CONTRACT_v2.md` and active PRDs but are not represented by the source-backed flows above. Preserve the contract sequences and state boundaries; do not report them as functioning flows.

Cross-role handoffs (Staff processing→Admin review, maker→checker→executor, Admin Data read/export) remain contract/product intent, not verified implementation. Before implementation, each needs actor/capability, resource scope, ownership transition, audit, failure/retry and concurrency evidence.
