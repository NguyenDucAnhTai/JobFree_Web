# Phase 09 R1 — Financial Safety and Correctness Review

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P09_R1`  
**State:** `REVIEW_REQUIRED`  
**Workspace:** `JobFree_Web`  
**Frontend branch / HEAD:** `feat/admin-finance-transaction` / `ae8adccdbc8eb10ed75290330f42f94d2bc99ff6`  
**Scope:** targeted R1 corrections to Phase 09 Finance; the unified six-tab route is preserved.

## Backend evidence and provenance

The accessible extracted source is `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`. It has no `.git` directory, so its supplied archive commit `08983f558bbcf925feaa02e33719ea1cf93d7fc7` and whether it is the newest Backend snapshot cannot be independently verified. Source hashes identify the files inspected, not the archive's provenance:

| Source | SHA-256 |
|---|---|
| `src/JobFreeAdmin.Api/Endpoints/Finance/FinanceCommandEndpoints.cs` | `10B8ABC2CB145BFE5851862DB09B65ED1D416BE9F463589EAA108C5E454EBBFB` |
| `src/JobFreeAdmin.Application/Services/FinanceServices/ExecutionCommandService.cs` | `99412C4C91509286C9A467B2C387A162A3A84F392FC9C4CEACAF47AC5FB56305` |
| `src/JobFreeAdmin.Application/Helpers/FinanceCommandClient.cs` | `42058900501035BA0814A2A6FFF581842DA33F78D9F4C1E496F35459BDC628B5` |
| `docs/API-CONTRACT_v2.md` | `0D9B8D2A1C5624E44DF9FE5CE1C832BAC37A807DAE7DD04A38051EFBB175F186` |

`FinanceCommandEndpoints` registers FIN-022 through FIN-029 and declares the action capability pairs. `FinanceValues.KindCapabilities` maps REFUND/ADJUSTMENT to `refund.execute` and PAYOUT_EXCEPTION/PAYOUT_BATCH to `payout.execute`. `ExecutionCommandService` permits FIN-028 only from READY and FIN-029 only from UNKNOWN/PROCESSING; both return the Backend's accepted command outcome. `FinanceCommandClient` documents that execution commands are relayed to another client service and that `commandId` is derived from actor, operation, aggregate, and idempotency key. The provider/client implementation and deployed runtime are not in this inspectable evidence set.

The Backend source implements proposal submission/cancellation as an `ApiEnvelope<CommandReceipt>` with `APPLIED`, incremented result version, and HTTP 200. FIN-028/029 return an `ApiEnvelope<ExecutionItem>` with HTTP 202; this is accepted work, not proof of settlement. These source observations are not runtime verification. The available OpenAPI directory has no Finance-specific OpenAPI document.

## Finding dispositions

| Finding | Disposition | Correction and evidence | Remaining limitation |
|---|---|---|---|
| FIN-F01 Resource isolation | **RESOLVED** | List and detail identities include `resourceKey`; request/proposal views use distinct React keys, resetting filters, pagination, selection, and detail state. Existing effect cleanup aborts reads and stale responses are keyed out. | No browser test was run. |
| FIN-F02 Conflicting financial commands | **RESOLVED** | Locks and unresolved-intent checks now share the logical `(authorization scope, resource type, resource ID)` key across actions. An unresolved FIN-028 intent permits only FIN-029 inquiry when the Backend-reported state is UNKNOWN/PROCESSING; Backend source documents that inquiry path. Intents persist in memory across tab/detail changes, and no new key or browser storage is used to bypass them. | The in-memory reconciliation record is lost on full page reload/process restart, as documented in the Phase 09 baseline. |
| FIN-F03 Execution capability classification | **RESOLVED** | Execution detail now loads its linked proposal and fails closed unless proposal/execution/approval IDs agree. Unknown kind renders no actions. Each action rechecks its exact kind capability through `financeCommandUseCase` immediately before global service dispatch; maker ownership/checker separation is revalidated at the command boundary. Backend remains authoritative. | Open D-01b still has no recent-MFA implementation; R1 does not alter Authentication or Backend policy. |
| FIN-F04 Conflict invalidation | **RESOLVED** | HTTP 409/412 invalidates the displayed detail identity immediately and starts a new detail read. Mutations stay unavailable during refresh; refresh failure leaves only the error/retry view. A previously uncertain command remains unresolved; the old payload/version is not changed or replayed. | No live API conflict was induced. |
| FIN-F05 Command receipt handling | **RESOLVED** | FIN-024/025 now parse the actual envelope and strict `APPLIED` receipt; resource ID/type, version, and null poll URL are checked. Execution response states are constrained to the Backend enum; accepted/processing results remain unresolved and are not described as settlement. | HTTP status is not surfaced by the shared transport; disposition relies on strict response DTO plus inspected Backend source. Runtime remains unverified. |
| FIN-F06 Mutation error classification | **RESOLVED** | Only a first-attempt response with an explicit allowlisted Backend rejection code clears intent. `REQUEST_IN_PROGRESS` remains accepted; idempotency conflict, 409/412 after prior attempt, timeout, network, 5xx, malformed response, and other ambiguous results remain unresolved. No automatic retry or key replacement was added. | The UI currently blocks replay of unresolved commands; no retry was exercised. |
| FIN-F07 Execution submission lifecycle | **BLOCKED** | Kept FIN-028 fail-closed for execution rows that were not created in the current in-memory session. Backend source permits READY submission but does not establish cross-session/other-operator provider deduplication from this snapshot; command ID varies with actor/key. | Provider/outbox implementation, stable merchant-reference deduplication, cross-session recovery, and current Backend provenance are unavailable. Do not enable historical READY execution submission until independently evidenced. |
| FIN-F08 Architecture correction | **RESOLVED** | Command UI now calls the Finance command use case, which checks authorization and calls the module data service; that service delegates to the global command API service and shared Admin API client. UI no longer imports the global command API service directly. | No broad read-module rewrite was performed. |
| FIN-F09 Detail UI | **RESOLVED** | `FinanceDetailView` uses resource-specific field allowlists, shows only supplied masked identity fields, excludes arbitrary object traversal, and omits raw IDs where a business reference exists. Money remains decimal-string based; null money remains blank. | Provider event descriptions/raw provider payloads remain intentionally excluded. |
| FIN-F10 Financial confirmation | **RESOLVED** | Confirmation is built from a schema-normalized deep-frozen payload and captures action, resource/version/state/kind. It displays available operation, business type, amount/currency, party or masked account where present, related reference, reason, current state, and action-specific impact warning. Missing receiver data is omitted, not invented. | Proposal/execution DTOs do not always contain a recipient or masked account; those fields cannot be shown where the source does not provide them. UI confirmation does not replace Backend authorization/MFA. |

## API and route status

The existing API integration matrix already maps Finance rows to `/admin-system/finance?tab=...`; R1 changes no route or API ID mapping. Canonical tabs and six legacy redirects remain as recorded in `PHASE_09_REPORT.md`.

P09 scope remains **28 API IDs**: **22 UI-connected**, **2 service-only** (FIN-022, FIN-034), and **4 Backend-route blocked** (FIN-032, FIN-033, FIN-035, FIN-040). The integration matrix includes three future Phase 10 rows in addition to those 28; they remain unimplemented. FIN-022 still has no safe evidence lookup/selection UI. FIN-034 still has no UI-discoverable reconciliation run ID. Recent-MFA support for FIN-026/FIN-028 remains an open Backend decision/limitation.

## Validation and evidence level

- `npm run build`: PASS for TypeScript, Landing, and Admin builds; Vite emitted its existing large-chunk advisory.
- `npm run lint`: FAIL on 11 errors in unchanged legacy `src/admin/**` files.
- Targeted Finance ESLint: PASS.
- `git diff --check`: PASS.
- Automated tests: NOT RUN, as instructed.
- Source review: completed for current Frontend files and the accessible extracted Backend source listed above.
- Backend runtime, deployed API, CORS, auth token acceptance, browser rendering, and real financial requests: NOT RUN.
- Dependencies, Public, Backend, Database, Authentication foundation: unchanged by R1.

## Review boundary

This is source-level remediation, not production readiness or runtime verification. Independent review is requested for all ten dispositions, especially Backend provenance, FIN-028 cross-session eligibility, D-01b MFA, and the receipt/status semantics. No financial mutation, test, stage, commit, push, merge, or Phase 10 work was performed.
