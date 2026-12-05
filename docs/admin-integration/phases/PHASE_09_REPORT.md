# Phase 09 — Finance and Transactions

## Execution status

**Implementation:** PARTIAL — source-level API/UI integration is implemented for 22 of 28 scoped API IDs. Two registered endpoints are service-only (FIN-022 and FIN-034); four endpoints are blocked because the inspected Backend snapshot has no registered route.  
**Build:** PASS for TypeScript, Landing, and Admin bundles.  
**Lint:** targeted changed-file ESLint PASS (0 errors, 0 warnings); full lint FAIL on 11 existing errors in unchanged `src/admin/**`.  
**Runtime/API/browser:** NOT RUN. No live financial request was sent.  
**Independent review:** requested; Phase 10 has not started.

## Baseline and evidence

- Frontend repository: `JobFree_Web`; branch `feat/admin-finance-transaction`; baseline `ae8adccdbc8eb10ed75290330f42f94d2bc99ff6`.
- Backend source: extracted `jobfree-admin-develop` folder; archive metadata supplied for commit `08983f558bbcf925feaa02e33719ea1cf93d7fc7`. The folder has no `.git`, so the commit identity and provenance cannot be independently verified.
- Contract: `jobfree-admin-develop/docs/API-CONTRACT_v2.md`.
- Route evidence: `src/JobFreeAdmin.Api/Program.cs` and endpoint registrations under `src/JobFreeAdmin.Api/Endpoints/Finance/`.
- Registered routes found: 24 of the 28 in-scope endpoint IDs. FIN-032, FIN-033, FIN-035, and FIN-040 are absent from the inspected source snapshot.
- Runtime behavior, deployed API origin, CORS, token acceptance, and downstream provider behavior remain unverified.

## Production routing and ownership

The feature is in the role-routed Admin System, not the legacy `src/admin/` application, Admin Data, or Staff portal. Routes are guarded for `ADMIN_SYSTEM` and the AUTH-002 capability required by each surface:

| Route | Required AUTH-002 capability |
|---|---|
| `/admin-system/finance/payments` | `payment.reconcile` |
| `/admin-system/finance/transactions` | `payment.reconcile` |
| `/admin-system/finance/requests` | `refund.execute` or `payout.execute` |
| `/admin-system/finance/executions` | `refund.execute` or `payout.execute` |
| `/admin-system/finance/receivables` | `cash_receivable.reconcile` |
| `/admin-system/finance/reconciliation` | `payment.reconcile` |

The menu is filtered from the same effective AUTH-002 capabilities. No role or capability is hardcoded as a grant. Backend authorization remains authoritative. Finance request listing itself requires `refund.execute`; users with only `payout.execute` are directed to proposal listing instead.

## Implementation

- Contract schemas are centralized in `src/api/admin/contracts/finance.schema.ts`; money DTO amounts stay decimal strings and reuse the existing VND money schemas.
- Read calls use the shared Admin API client through `src/services/admin/finance-read.service.ts`, module service/use cases, and the shared Admin UI table, pagination, loading, error, retry, and detail-dialog components.
- Cursor pagination is used for payments and transactions; numbered pagination is used for finance requests, proposals, executions, receivables, and reconciliation items.
- Transaction detail requests include FIN-021 ledger entries. FIN-034 has a detail service, but the current contract/source provides no run-list endpoint or run ID from the reconciliation item UI, so it is not reachable from the page.
- Command schemas and calls live in `src/services/admin/finance-command.service.ts`; proposal/execution command controls are in `src/pages/admin-system/finance/shared/FinanceCommandActions.tsx`.
- Commands require a reason and a separate confirmation. Preconditions and payload schemas are checked before creating an intent; synchronous locks block duplicate sends; `Idempotency-Key` and `expectedVersion` are sent according to the contract. No automatic retry or new key is used after an uncertain result. `ACCEPTED` receipts remain unresolved and are not reported as applied.
- Intent payloads and identifiers remain in memory, scoped to the authenticated user, subject, session, and current capabilities. Session/authorization replacement clears them. Reload, logout, or process restart also loses the frontend reconciliation record; Backend idempotency remains necessary.
- Maker/checker separation is enforced by the Backend. The UI hides approval for the same visible maker identity and requires the relevant approval capability; this is not a substitute for server enforcement.
- FIN-028 is reported as accepted/processing only when the Backend returns that state. It is not displayed as completed settlement. UNKNOWN executions expose inquiry and do not permit another submission.
- Receivable commands and reconciliation run/match/resolution actions remain unavailable where the Backend routes are absent.

## API disposition

| IDs | Source/UI disposition |
|---|---|
| FIN-001, FIN-002 | Connected to payment list, filters, cursor paging, and detail. |
| FIN-003, FIN-004, FIN-021 | Connected to transaction list/detail and linked ledger view. |
| FIN-007, FIN-008 | Connected to refund-request list/detail. |
| FIN-009, FIN-010 | Connected to proposal list/detail. |
| FIN-011, FIN-012 | Connected to execution list/detail. |
| FIN-015, FIN-016 | Connected to receivable list/detail; write actions unavailable. |
| FIN-017, FIN-018 | Connected to reconciliation-item list/detail. |
| FIN-022 | Service-only. The create DTO requires 1–20 evidence UUIDs, but the available UI flow provides no evidence lookup/selection source; there is no manual UUID entry or unsafe create control. |
| FIN-023, FIN-024, FIN-025, FIN-026 | Connected to draft update, submit, cancel, and checker decision controls on existing proposals. `ACCEPTED` receipts stay unresolved; only confirmed `APPLIED` results clear the intent. |
| FIN-027, FIN-028, FIN-029 | Connected to create execution from approved proposal, submit, and inquiry controls with idempotency and expected-version handling. |
| FIN-034 | Service-only; no safe UI-discoverable reconciliation run identifier in the inspected API surface. |
| FIN-032, FIN-033, FIN-035, FIN-040 | BLOCKED: no matching registered Backend route in the inspected snapshot; UI states unavailability and does not issue these calls. |

The four absent routes are treated as Backend blockers, not as frontend failures. FIN-022 is also not exposed as a UI command because the required evidence source is unavailable. All registered endpoints are source-inspected only; none is runtime-verified. The contract decision D-01b leaves recent-MFA step-up unavailable for FIN-026 and FIN-028; this task did not change Authentication policy.

## Validation

- `npm run build`: PASS; TypeScript and both Vite builds completed. Vite emitted the existing large-chunk advisory.
- Targeted ESLint: PASS for the finance implementation, schemas, services, route, guard, and menu files.
- `npm run lint`: FAIL on 11 existing errors under unchanged legacy `src/admin/**` files; no new changed-file lint errors remain.
- `git diff --check`: PASS.
- Automated tests: NOT RUN, as directed.
- Live API, browser, CORS, and real financial operations: NOT RUN.

## Review boundary

This report does not claim deployment readiness or user visual acceptance. Independent review should inspect command payloads, Backend contract/source provenance, AUTH-002 behavior, and the four unavailable routes. No commit, push, merge, or Phase 10 work was performed.

## UI consolidation revision

- Canonical entry: `/admin-system/finance`; `?tab=` selects one of `payments`, `transactions`, `requests`, `executions`, `receivables`, or `reconciliation`.
- This revision supersedes the six standalone route entries in the original P09 routing table above:

| Tab | Canonical URL | AUTH-002 capability |
|---|---|---|
| Thanh toán | `/admin-system/finance?tab=payments` | `payment.reconcile` |
| Giao dịch | `/admin-system/finance?tab=transactions` | `payment.reconcile` |
| Yêu cầu & đề nghị | `/admin-system/finance?tab=requests` | `refund.execute` or `payout.execute` |
| Chuyển tiền | `/admin-system/finance?tab=executions` | `refund.execute` or `payout.execute` |
| Công nợ | `/admin-system/finance?tab=receivables` | `cash_receivable.reconcile` |
| Đối soát | `/admin-system/finance?tab=reconciliation` | `payment.reconcile` |
- Legacy paths remain guarded and redirect with replacement history: `/admin-system/finance/payments`, `/transactions`, `/requests`, `/executions`, `/receivables`, and `/reconciliation` to the matching canonical tab.
- The Admin System sidebar now exposes one capability-filtered “Tài chính” item. The canonical route and each tab independently check the current AUTH-002 capabilities; the first allowed tab is selected when the query is absent, invalid, or no longer authorized.
- Only the selected module is mounted. Switching tabs unmounts it, aborting its pending read/detail requests and preventing stale responses from updating the next module. Financial mutation requests are not aborted or replayed by tab navigation; module-level in-memory intents remain available across unmounts for the current authorization session.
- API counts and Backend limitations remain unchanged: 22 UI-connected, FIN-022 and FIN-034 service-only, and FIN-032/033/035/040 without registered routes in the inspected snapshot. No Phase 10 work was started.
- This revision was validated by build, lint and diff checks only; browser/runtime navigation and Backend requests were not run.

## R1 correctness and financial-safety revision

R1 dispositions, source hashes, and validation evidence are recorded in `PHASE_09_R1_REPORT.md`. The six-tab route, capability mapping, legacy redirects, API inventory, and unavailable Backend routes remain unchanged.

Corrected the earlier receipt wording: in the inspected Backend snapshot, FIN-024 and FIN-025 return HTTP 200 `ApiEnvelope<CommandReceipt>` with `status=APPLIED`; FIN-028 and FIN-029 return HTTP 202 with an `ExecutionItem`, which represents accepted asynchronous work. No command is reported as settled from acceptance alone.

Cross-action intent locks now cover each resource; request/proposal list identity is isolated; stale 409/412 details are invalidated; command action authorization runs through a use case immediately before service dispatch; detail rendering uses resource field allowlists; confirmation freezes the validated payload. FIN-028 remains fail-closed for pre-existing READY executions because provider-side/cross-session idempotency is not evidenced by the available Backend snapshot. The extracted source has no `.git`, so its supplied archive commit and currentness remain unverified.
