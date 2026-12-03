# Business Flows

The following flows distinguish current executable backend evidence from contract-only intent. Current route implementation contains dashboard reads and worker-availability snapshot/stream only.

## Current source-backed flows

1. **System dashboard read:** client → authenticated `/v1/internal` session policy → `operations.dashboard.read` filter → request validation → dashboard service → configured read-model/query dependency → API envelope. Six independent GET operations AN-020…AN-025. Runtime/data-source availability is not verified.
2. **Worker availability:** client → same authentication/capability chain → snapshot or SSE stream RT-001/RT-002 → availability service → configured client query/RabbitMQ path. Contract reconnect semantics have a documented gap; no runtime check was run.
3. **Health:** anonymous `/health/live` and `/health/ready`; readiness reports dependency status and may return 503. Backend-only, not an Admin UI feature.

## Planned contract-only flows

Jobs/assignment, cases, user/PII, verification, finance/refund/payout/closing, catalog, IAM/config, audit, exports and notifications are described in `docs/API-CONTRACT_v2.md` and active PRDs but have no corresponding registered business routes in the audited `develop` snapshot (except the eight above). Preserve the contract sequences and state boundaries; do not report them as functioning flows.

Cross-role handoffs (Staff processing→Admin review, maker→checker→executor, Admin Data read/export) remain contract/product intent, not verified implementation. Before implementation, each needs actor/capability, resource scope, ownership transition, audit, failure/retry and concurrency evidence.
