# Backend / Frontend Alignment Findings

## Phase 01 transport update — 2026-12-03

The Frontend now has an isolated Admin HTTP client that targets the previously audited `/v1/internal` prefix. This is transport availability only: it does not reconcile the 27 FE family reservations to individual Backend routes, prove the current Backend baseline, or mark any endpoint integrated. The Backend clone and `docs/API-CONTRACT_v2.md` were not present in this execution workspace. Keep DTO/envelope, trace, pagination and runtime alignment unresolved until the official source is available. The Public Axios client remains unchanged.

| Finding | Evidence | Current behavior | Intended/source-of-truth | Severity / phase | Proposed resolution / approval |
|---|---|---|---|---|---|
| ALIGN-000 | R2 approved decision; Backend `docs/API-CONTRACT_v2.md:1-3`; FE supporting API contract `docs/prd-reference/supporting/JobFree_API_Contract_v2.0.md:1-8,25-43,475-539` | Backend API Contract is the primary integration specification for this program. It has 178 endpoint IDs under `/v1/internal` plus webhooks. FE supporting contract is Draft Iteration 1, defaults to `/api/v2`, reserves 27 API families and has no detailed business endpoint rows. | Use Backend contract for endpoint/method/path/DTO intent; preserve FE supporting contract only as an unresolved family crosswalk, not competing endpoint authority. | P0 integration dependency | Map the 27 FE families to the approved Backend contract or record `NOT_APPLICABLE` with owner rationale before each feature integration. Preserve the approved authority decision; do not reopen it. |
| ALIGN-001 | Backend `Program.cs:91-117`, endpoint modules `SystemDashboardEndpoints.cs:23-67`, `WorkerAvailabilityEndpoints.cs:23-40`; contract has 178 unique endpoints | Refreshed `develop` remains 8 registered business routes, 2 health routes, and conditional `/metrics`; current local and fetched origin/develop are the same commit | Contract inventory is not implementation or runtime proof | P0 planning blocker; all business phases | Use current source per phase; require endpoint/code evidence before marking integrated. |
| ALIGN-002 | `Roles.cs`, `Capabilities.cs`; FE `InternalRole.ts`, route modules | Backend: lowercase `staff`, `admin_system`, `admin_data`; FE: uppercase `ADMIN_SYSTEM`, `ADMIN_DATA`, `CUSTOMER_SUPPORT` | Three backend roles; dedicated Staff target | P0 authorization/portal | Approve mapping and replace mock role identity in Phase 02/03; do not equate CUSTOMER_SUPPORT to staff without approval. |
| ALIGN-003 | Backend `InternalAuthenticationExtensions.cs`; `API-CONTRACT_v2.md` §AUTH-002; R2 searched current source and reachable Git history after fetching origin/develop | Supabase JWT/session/principal validation exists, but AUTH-002 route/DTO/service are absent at current published `develop`; local and fetched remote agree | FE needs authoritative current capability context; user clarification identifies AUTH-002 as intended endpoint | Blocks protected FE integrations | Backend owner must identify a published commit/branch containing the supplied files or reconcile the clarification against `develop`; do not invent or implement the route in this audit. |
| ALIGN-004 | Frontend `AdminAuthContext.tsx`, `apiClient.ts`, AdminApp routes | Mock principal default/localStorage; some API transport reads localStorage token and generates idempotency key; not evidence of secure integration | Real auth/session and approved DTO/error contract | P0 security | Phase 02 establish one source, secure token handling, logout/revocation and fail-closed behavior; security owner review. |
| ALIGN-005 | RT route XML summary, `docs/api-checklist.md` RT rows | `operations.dashboard.read` is enforced; contract/checklist notes alternative `job.assignment.manage` not in 23 capabilities; reconnect re-snapshots | Capability and replay contract need resolution | P1/P2, gate realtime | Approve capability vocabulary; define replay/Last-Event-ID semantics and add missing tests before marking RT fully aligned. |
| ALIGN-006 | FE `AdminSystem.route.tsx`, `AdminData.route.tsx`, `CustomerSupport.route.tsx`; legacy `AdminApp.tsx` | Two app trees; role-separated admin routes and legacy broad app; no dedicated Staff route | One shared Admin portal plus dedicated Staff Portal | P0 architecture | Plan compatibility and staged migration after auth/capability foundation; do not change route in audit. |
| ALIGN-007 | Backend API contract money schemas and FE models/types; full DTO diff not completed | DTO/money/date/error/pagination parity not yet verified across 178 endpoints | Canonical API contract and data model govern intended semantics | P0 before affected modules | Perform endpoint-level contract/code diff by phase, including nullable/money decimal+currency and ProblemDetails. |
| ALIGN-008 | Current committed `src/routes/router.const.ts:1-38` defines `PUBLIC`, `AUTH`, `ADMIN_SYSTEM`, `ADMIN_DATA`, `CUSTOMER_SUPPORT`, and `FORBIDDEN`; current route consumers resolve to these groups. The full build passed after the preserved Landing Page edit. | R0 claim that only `PUBLIC` was exported is not reproduced in the current Frontend HEAD; build runs `tsc -b`, landing Vite build and Admin Vite build. | Route constants and consumers compile and preserve established paths. | NOT_REPRODUCED at current baseline; no code fix needed for this finding. | Correct the historical audit status; recheck only if the route files change. |
| ALIGN-009 | Backend `openapi/admin/jobfree-admin-internal-auth-v0.2.yaml` declares `paths: {}`; `jobfree-admin-foundation-v0.1.yaml` defines only health paths; API Contract has 178 route definitions | Static OpenAPI YAML does not enumerate business endpoints; runtime-generated Swagger was not validated | API tooling should describe the same approved operations and security boundary | P1 contract/tooling risk | Backend owner choose generated Swagger as the authoritative publication or maintain a generated/synchronized spec; add drift validation. |

No endpoint schema has been synthesized to resolve these differences. Owners/approval dates remain unassigned in source; owner must be named before affected integration is authorized.

## Phase 08 R0 — Catalog integration update — 2026-12-05

The extracted Backend snapshot at `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop` and its `docs/API-CONTRACT_v2.md` were inspected for the Phase 08 catalog families. Archive metadata identifies `08983f558bbcf925feaa02e33719ea1cf93d7fc7`; the extracted directory has no `.git` metadata, so this value is provenance metadata and not a verified working-tree HEAD. The six catalog endpoint extension registrations cover the 24 in-scope CAT IDs. Corresponding read/write service implementations were inspected. Runtime was not queried.

## Phase 08 R1 — Catalog lifecycle and DTO alignment — 2026-12-05

R1 preserves the R0 route/API scope and uses the same extracted Backend evidence. Aggregate head is the maximum version; lifecycle receipts use the target version except RESTORE, which creates head + 1. Frontend commands re-read the aggregate and target immediately before dispatch, and validate receipt identity/status/version. The cancellation write DTO exposes only the documented fields and one supported cutoff basis; service sub-service IDs may be omitted for Backend assignment. Catalog mutation intents are kept in memory and scoped to actor/session/capabilities/generation. Runtime availability and retry guarantees remain unverified; D-23 activation stays blocked. See `phases/PHASE_08_R1_REPORT.md`.

Read routes for service categories, priority tiers, and cancellation policies allow `catalog_pricing_priority.manage` or `operations.dashboard.read`; write routes require `catalog_pricing_priority.manage`. The Admin System FE routes now use the same current capability context, and the Backend remains the authorization authority.

| Finding | Evidence | Disposition |
|---|---|---|
| ALIGN-P08-01 | Backend `VersionLifecycleService` contract/source, D-23: approval step for financial-impact configuration activation is unresolved. | CAT-014 and CAT-019 remain partially connected; priority-fee and cancellation-policy ACTIVATE is disabled. No approval behavior was invented. |
| ALIGN-P08-02 | Contract response definitions and read services distinguish unpaged resource lists from cursor-paged version history. | Frontend preserves the response shape and only exposes cursor history pagination. |
| ALIGN-P08-03 | `MoneyDto` uses a string amount; business timestamps are UTC instants with `Asia/Ho_Chi_Minh` business-time semantics. | Fee amounts stay strings; catalog date-time input/display uses the business timezone. |
| ALIGN-P08-04 | Local Backend archive has no Git metadata; no deployed environment request was authorized or performed. | Route/service source evidence is separate from runtime availability; runtime, CORS and deployed API statuses remain NOT_TESTED. |

## P00-02 R1 authorization alignment

`DEC-P00-02: BACKEND_CLARIFICATION_RECEIVED_SOURCE_VERIFICATION_REQUIRED` (R1). The clarification is recorded; source-level route/DTO verification is still required, so the finding remains open.

### R2 baseline reconciliation

Backend root `C:/Users/taing/OneDrive/Desktop/jobfree-admin`; expected `origin` verified. Local branch and upstream are `develop` / `origin/develop`. The working tree was clean. `git fetch origin develop` succeeded (exit 0); `origin/develop` and local HEAD both equal `dfd64eaa750fe77bac4101f3a66c41ded24481b0`, `git log HEAD..origin/develop` is empty, and `git rev-list --left-right --count HEAD...origin/develop` is `0 0`. No pull was needed.

Only local refs `develop` and `origin/develop` are available. Full `src` search and reachable-history searches (`git log --all -S'session-context' -- src`, `git log --all -S'CaseService' -- src`, and full-history path search for the three `SessionContext*` names) found no implementation. The supplied clarification therefore cannot be attributed to published `origin/develop` or locally reachable history; it may refer to an unpublished commit or another branch, which is unavailable to verify. `AUTH-002` remains `CONTRACT_ONLY`.

Current API reconciliation: 178 contract IDs; 8 source-implemented business routes; 2 partially implemented health routes; 1 conditional/unknown metrics record; 170 contract-only rows; 181 inventory records total. Runtime verification remains 0. See R2 report for route/count breakdown and limits.

| Finding | Evidence | Current disposition | Required action |
|---|---|---|---|
| AUTH-DEC-01 | User decision update; Supabase Auth boundary | Authentication identity/session/token lifecycle only; business RBAC belongs to Backend Admin DB. No JWT role claims, Supabase business-table reads, or FE authorization from metadata. | Preserve this boundary in future auth integration. |
| AUTH-DEC-02/03 | Backend `Roles.cs`, `Capabilities.cs`, `AdminSeed.cs`, `PrincipalRepository.cs` at `dfd64eaa750fe77bac4101f3a66c41ded24481b0` | Three roles and 23 capability keys verified in source. DB query resolves active role and non-revoked grants. Production DB contents/runtime not checked. | Keep static source grants distinct from effective runtime grants. |
| AUTH-DEC-04 / AUTH-002 | Backend contract §AUTH-002; R2 fetched origin/develop and searched source/reachable history | Contract defines `GET /v1/internal/session-context` and response schema; current published develop and reachable history have no matching route, DTO or service. `InternalAuthenticationExtensions` says no `/login` or `/me`; these are distinct from AUTH-002. | Backend owner must identify/publish the source baseline named by the clarification or reconcile it with develop. Do not implement an invented substitute. |
| AUTH-Q01/Q02 | `PrincipalRepository` returns role arrays; principal-role relation permits distinct assignments | User confirms single-role policy; portal selection/switching are unsupported. Frontend rejects role arrays with other than one supported role. Backend source enforcement remains unresolved. | Backend owner: align source enforcement; no Frontend portal-selection work. |
| AUTH-Q03 | Case entity includes `assigned_principal_id`; no Case endpoint/service found in audited source | Case access and all other module resource scopes are not verified. A data field alone is not enforcement. | Backend owner verifies per-module capability, resource and state authorization; do not generalize Case scope. |
| AUTH-Q04..Q06 | Backend contract/docs and inspected auth source | `/login`, `/me`, and AUTH-002 are distinct; docs `admin-auth-keyless.md` and `proposal-role-management.md` are absent in this clone. Session-row checks exist in source; Supabase global sign-out effects, refresh-family revocation and MFA/recent-auth requirements remain unverified. | Keep open; do not modify Backend documentation in Phase 00. |

IAM contract references, retained for Phase 13:

| API | Contract method/path | Capability | Source status |
|---|---|---|---|
| IAM-005 | `GET /v1/internal/roles` | `principal_capability.manage` | Contract-only; no IAM route registered in audited source. |
| IAM-006 | `GET /v1/internal/roles/{roleCode}` | `principal_capability.manage` | Contract-only; no IAM route registered in audited source. |
| IAM-011 | `GET /v1/internal/capabilities` | `principal_capability.manage` | Contract-only; no IAM route registered in audited source. |

These are role/capability administration or inspection contracts, not the authoritative current-session permission source. Keep them in Phase 13. Do not infer dynamic role creation/editing approval from these read contracts.

The Backend source repository was clean on `develop` at the commit above when inspected. No runtime request or Backend tests were executed. This section records source/contract alignment, not runtime availability.

## R3 audit/readiness separation

The Backend contract remains the primary endpoint specification. Inventory audit status is recorded separately from contract completeness, Backend implementation, FE integration and runtime status in both endpoint CSVs. 178 contract IDs remain reconciled as 8 registered business routes and 170 contract-only on the accepted Backend baseline; no runtime checks are implied. The FE supporting document remains a family-level draft, so no exact UI action is assigned to a contract ID without evidence. All 235 UI occurrences are reviewed in `UI_ACTION_INVENTORY.csv`; zero API_QUERY/API_MUTATION handlers were observed. AUTH-002 remains `BLOCKED_BY_BACKEND_BASELINE`, pending the Backend owner supplying the referenced source baseline.

## P00 R4 replacement snapshot reconciliation (current)

Prior R0–R3 route counts and AUTH-002 absence refer to the obsolete Backend checkout. In the replacement source snapshot, 157 of 178 unique contract endpoint IDs are registered; 21 are absent (full list in `phases/PHASE_00_REPORT.md`). Contract catalog paths are 178 unique method/path pairs. Static OpenAPI files remain incomplete. No Frontend endpoint service/call or runtime request was verified. The FE family-to-endpoint crosswalk and `/api/v2` draft versus Backend `/v1/internal` remain unresolved; the Backend contract is still the intended endpoint source and the two route paths must not be silently merged.

## Phase 02 R2 AUTH-002 frontend status

The Frontend now calls `GET /v1/internal/session-context` using the shared Admin API transport after Supabase sign-in/session restore. The response is checked for envelope shape, principal ACTIVE status, required identity/session fields, exact Supabase subject match, and supported role/capability data. The Frontend accepts one supported role and rejects empty, multiple, or unknown roles. Backend source can represent multiple roles; policy alignment remains a product decision. Source/contract evidence is not runtime evidence: the configured Render readiness request timed out and the local Supabase URL fails the required project-root check.

## Phase 02 R4B runtime and Identity Review reconciliation

User reports Backend Authentication has been fixed; this remains user-reported until live requests are observed. In R4B the configured `/health/live`, `/health/ready`, and `OPTIONS /v1/internal/session-context` probes returned no HTTP response in the execution environment. AUTH-002 source/DTO details remain supported by the prior replacement-snapshot audit in `phases/PHASE_00_REPORT.md`; the Backend contract/source is not present in the current Frontend workspace and live runtime is unverified.

The Frontend schema requires `{data,meta}` with actorId, authSubject, sessionId, displayName, email, ACTIVE status, roles, capabilities and nullable sessionNotAfter, validates one supported role and matches the Supabase subject. No contract-backed defect was found; no code change was made. FE still fails closed for multiple roles. The prior Backend source audit found role assignment arrays, so server-side exactly-one enforcement is unresolved.

The requested `/v1/internal/identity-reviews` GET/reveal/decision routes are not present in the current approved endpoint inventory or accessible official contract. Existing VER-001–VER-005 `/v1/internal/verifications` entries are separate; no equivalence is inferred. Exact endpoint IDs, required capabilities, resource scope, DTOs, filters/pagination, state/decision values, reveal controls, auditing, concurrency, idempotency, implementation and runtime status remain blocked pending the current Backend contract/source. No request or identity data access occurred.

## Phase 07A.1 R0 — IDR-001 reconciliation (supersedes the earlier Phase 02R4B IDR paragraph)

The user-designated extracted Backend snapshot at `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop` was inspected read-only; it has no `.git` metadata, so no Backend HEAD or archive-to-folder identity is asserted. The separate OpenAPI SHA-256 is `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`.

`IdentityReviewEndpoints.MapIdentityReviews` registers `GET /v1/internal/identity-reviews` as `IDR-001` with `verification.review`. `IdentityReviewListRequest` defaults `status` to `pending_review`, `limit` to 50, accepts optional `worker`/`employer` and a maximum 512-character opaque cursor, and the validator caps limit at 100. `IdentityReviewListResponse` returns items and nullable `NextCursor`; item fields and nullable decision metadata match the inspected DTO. The mapper supplies already-masked data from the downstream list query. This is contract/source evidence only; runtime availability and deployed permissions are NOT_TESTED.

The Frontend uses `GET` via `adminApi` with matching query fields, validates `{data,meta}` and item/nullability shapes, and does not call reveal or decision. See `phases/PHASE_07A_1_REPORT.md` for source hashes, dispositions and runtime boundaries.

## Phase 03B R0 — current Backend snapshot reconciliation

The user-designated extracted source is `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`; it has no `.git` metadata. Archive comment `7b319357f25add155a76af4ec9d86148eb2ca99a` was supplied with the task but cannot be bound to this directory, so no Git HEAD or archive match is claimed. The separate Identity Review OpenAPI file SHA-256 is `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`.

Read-only inspection found 161 unique named endpoint IDs under the API endpoint tree. The three Identity Review IDs are newly represented in the Frontend registries. Inventory reconciliation after this addition is 184 unique Frontend IDs versus 161 Backend named IDs: 36 Frontend IDs are not named in the current Backend tree; 13 Backend IDs remain absent from Frontend inventory (BNR-001–004, PRM-001, WDR-001–008). Do not interpret ID lists alone as a complete contract audit. Other source modules have changed since the previous inventory baseline and need a separate reconciliation checkpoint.

IDR-001 is a masked GET queue with cursor/limit/status/role inputs; IDR-002 is a reason-required sensitive reveal with `Cache-Control: no-store`; IDR-003 is approve/reject with UUID `Idempotency-Key`, reject reason and conflict handling. All three require `verification.review`; source service inspection shows audit-before-command for reveal/decision. These are source/contract findings only; no live call or ID data was accessed. Frontend integration remains not started; Phase 03B adds only route preparation.

## Phase 07A.1 R1 masking clarification

OpenAPI explicitly guarantees that only the final three CCCD digits are visible and that DOB day/month are hidden with year visible. The Backend mapper passes these values through from its downstream list client; the inspected mapper does not validate masking, and no downstream mask grammar or exact name-mask format was available. Frontend IDR-001 therefore enforces only the documented digit/date guarantees and non-empty name fields. Invalid payloads fail with a generic sanitized error. This is contract/source-based defensive validation; no runtime response or real identity record was accessed.
## Phase 07A.2 — IDR-002 source/contract alignment

The separate Identity Review OpenAPI spec (SHA-256 `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`) defines `POST /v1/internal/identity-reviews/{submissionId}/reveal`, requiring `verification.review` and a reason trimmed to 5–300 characters. The success envelope contains submissionId, fullName, a 12-digit string idNumber, dateOfBirth, and trace/generated metadata. `IdentityReviewEndpoints` uses `ApiResults.Ok`, whose source sets `Cache-Control: no-store`. `IdentityReviewService.RevealAsync` writes StaffAudit before issuing the downstream reveal command; audit failure fails closed. Runtime behavior has not been called or verified.

The Frontend validates reveal inputs before dispatch through the shared client, validates the envelope, and requires the returned submissionId to match. It does not claim audit success, secure memory erasure, or deployed availability. Backend source maps a non-pending submission to `IDENTITY_REVIEW_NOT_PENDING`/409, but the IDR-002 OpenAPI response list omits 409. The Frontend uses a generic safe conflict message pending contract reconciliation. Existing single-role model limitations remain unchanged. IDR-003 status at the previous R1 checkpoint was not implemented; current R0 execution evidence is recorded below.


## Phase 07A.2 R1 state and error reconciliation

The OpenAPI lists 409 for IDR-003 (decision), not IDR-002 (reveal). IdentityReviewService.RevealAsync sends the downstream reveal command and its shared Ensure mapper translates a returned IDENTITY_REVIEW_NOT_PENDING to 409. The available client-backend requirements describe the reveal payload/response but document this error for decision only. Thus Backend can map the code, while downstream reveal behavior is not independently specified or runtime verified. Frontend now offers reveal only for pending_review and keeps processed records masked; the UI check is not a substitute for Backend enforcement. The IDR-002 409 contract discrepancy remains open.

CorrelationExtensions.UseRequestCorrelation sets trace IDs from W3C ActivityTraceId.ToString() or a random W3C trace ID; the UI accepts exactly 32 lowercase hex characters. Source-based no-store/audit findings are not runtime observations.

## Phase 07A.3 R0 — IDR-003 decision integration

The current separate Identity Review OpenAPI file (SHA-256 `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`) specifies `POST /v1/internal/identity-reviews/{submissionId}/decision`, a UUID path and required canonical UUID `Idempotency-Key`. Request decision is `approve|reject`; reason is optional for approval and required for rejection, with Backend validation after trimming to 5–300 characters. Success requires `data.submissionId`, status `approved|rejected`, and trace/generated metadata. Responses include validation/auth/capability/not-found/conflict/rate-limit/server/dependency errors.

`IdentityReviewEndpoints` requires `verification.review`, validates the key and body, and routes to `IdentityReviewService.DecideAsync`. The service records a StaffAudit request event before sending `identity_review_decide`; audit failure prevents command dispatch. The same Idempotency-Key is passed to the downstream command service and placed in its payload. The command transport allocates a new RabbitMQ correlation command ID for each HTTP attempt, so stable retry/deduplication ultimately depends on downstream idempotencyKey handling; that implementation is outside the available snapshot and exactly-once behavior is not claimed. Audit `requested` means an attempt was recorded, not that the downstream decision succeeded.

Frontend R0 adds strict input/response validation, matched submission/status verification, a masked-only explicit confirmation flow, actor/subject/session/submission/payload-bound in-memory attempt, explicit same-key retry only for uncertain outcomes, and queue reconciliation. No live decision was made. Synthetic tests pass; runtime, browser interaction, downstream replay and deployed audit remain unverified. Existing portal/role enforcement and resource scope limitations remain unchanged.

## Phase 09 R1 Finance command evidence

In the inspected Backend snapshot, FIN-024/FIN-025 proposal submit/cancel commands return an `ApiEnvelope<CommandReceipt>` with `status=APPLIED`, incremented `resultVersion`, and HTTP 200. FIN-028/FIN-029 execution submit/inquiry return HTTP 202 execution results; acceptance or `PROCESSING`/`UNKNOWN` is not settlement. The frontend validates these distinct response shapes and keeps unresolved execution intents until a terminal execution result is observed. Backend provider/outbox deduplication and deployed behavior remain unverified; see `phases/PHASE_09_R1_REPORT.md`.

R2 explicitly requires `status=APPLIED` before FIN-024/025 success is reported. FIN-029 is an asynchronous command (202) whose `Location` points to the execution resource. An accepted UNKNOWN/PROCESSING inquiry stays unresolved; the UI permits manual detail reload but blocks a repeated inquiry until a terminal, newer resource version is observed. Since provider completion timing and safe subsequent-inquiry cadence are not established by the accessible snapshot, the frontend remains fail-closed. Cleanup and callbacks are bound to the current authorization generation and resource/version; stale reads cannot clear intents created after they began or intents pending when they began. See `phases/PHASE_09_R2_REPORT.md`.
## Phase 07B — CASE source reconciliation

The extracted Backend snapshot registers CASE-001–007 under `support.case.manage`. Backend `CaseScope` grants `admin_system` all-case access and limits other eligible principals to assigned cases; case detail/events return not-found outside scope. The Frontend routes retain Admin System and Customer Support RoleGuards and add the same AUTH-002 capability. The Staff UI does not approximate scope with client-side filtering.

Backend `CaseValues.Types` includes three values beyond the current API contract list: `CASH_PAYMENT_DISPUTE`, `EMPLOYER_NON_PAYMENT`, and `WORKER_RECEIVABLE`. The Frontend schema accepts the source values to read current rows; the contract must be reconciled. Backend linked-source validation uses Client Backend query requirements; no runtime availability was verified. See `phases/PHASE_07B_REPORT.md` for action-level limits and source evidence.
# Phase 09 Finance integration reconciliation

The P09 frontend reads the official `docs/API-CONTRACT_v2.md` and inspected `src/JobFreeAdmin.Api/Endpoints/Finance/` in the replacement `jobfree-admin-develop` source snapshot. Route registration is evidence of a registered endpoint only, not proof that dependencies are healthy or the deployed service is reachable. The extracted folder has no `.git`; its supplied commit metadata cannot be independently verified.

The current frontend connects registered read routes for payment, transaction, finance request, proposal, execution, receivable, reconciliation-item, and transaction-ledger views, plus registered proposal and execution commands. Every command remains behind AUTH-002 capability/role guards and explicit reason/confirmation; Backend approval and resource checks remain authoritative. FIN-028 acceptance and `PROCESSING`/`UNKNOWN` are not treated as settlement. Money remains an integer string in VND DTOs and is formatted with the shared BigInt-safe formatter.

Reconciliation: FIN-032 (receivable commands), FIN-033 (start run), FIN-035 (match), and FIN-040 (resolve) are defined in the contract but have no registered route in the inspected snapshot. FIN-034 is registered and has a read service, but no run-list route or UI-visible run ID currently connects it to the page. These are not represented as working controls. Runtime status for all P09 routes is NOT TESTED; no production API request, CORS check, provider call, or financial mutation was made. See `phases/PHASE_09_REPORT.md` and the P09 rows in `API_INVENTORY.csv` / `API_INTEGRATION_MATRIX.csv`.

## Phase 10 Finance API alignment

The inspected extracted Backend snapshot registers FIN-005/006 (payables), FIN-013/014 (payout batches), FIN-019/020 (periods), and FIN-036/038 (period checks and run detail) as GET routes. Their source-declared capabilities are `payout.execute` for payables/batches and `payment.reconcile` OR `settlement.deterministic.execute` for periods/check reads. The Admin System Finance page connects these eight reads through the shared API client and strict DTO/query schemas. Payable legal/bank values remain masked in the UI, and batch totals use the Money DTO formatter without frontend arithmetic.

Phase 10 R1 reconciliation: detail responses now validate resource identity. Backend source maps omitted and false `eligibleOnly` to false; contract behavior only confirms that true selects eligible payables, so the UI does not offer a false-only filter. Period check currentness is accepted only for `SUCCEEDED`, matching `inputRevision`, and `freshness=FRESH`; `periodVersion` is informational per the contract. FIN-036's source returns not-found for either a missing period or absent checks, so the user-facing state remains neutral. See `phases/PHASE_10_R1_REPORT.md`.

FIN-030/031/041 (payout batch commands) and FIN-037/039 (period checks/commands) are defined in the API contract but no corresponding route was found in the inspected Backend source snapshot. They remain unimplemented and are recorded as backend-route blockers. Route registration does not establish downstream service availability; no live request or financial operation was performed. The extracted snapshot has no `.git` metadata and deployed runtime was not verified. See `phases/PHASE_10_REPORT.md` and the Phase 10 inventory/matrix rows.

## Phase 08 R2 — Lifecycle safety evidence — 2026-12-05

The Frontend allows authorized CAT-005/015/020 previews independently of D-23, while keeping activation disabled. Backend source persists each preview record for five minutes. Its idempotency middleware checks only UUID syntax, and the preview handler neither receives nor stores the idempotency key; no preview lookup/replay route was found. Current preview responses always include an unavailable affected-job-count warning and `affectedFutureCount: null`, so activation fails closed. See `phases/PHASE_08_R2_REPORT.md`. No deployed runtime was queried.

## Phase 14 Audit and Realtime alignment

- **AUD-001/AUD-002:** source registers both routes and requires `principal_capability.manage`. The active Admin System PRD describes scoped audit viewing. `AuditService.ListAsync` binds the cursor to the viewer actor but passes no viewer row scope to the repository query; `FindAsync` looks up by event ID only. Actor-bound cursor scope does not filter rows. Frontend exposure is blocked pending an approved server-side scope decision.
- **RT-001:** registered snapshot route requires `operations.dashboard.read`; source returns `asOf`, `sequence`, `totalAvailable`, regions, and freshness. Region-level authorization scope and official region labels are not established. The Phase 14 page is restricted to the Admin System portal plus exact AUTH-002 capability and offers no arbitrary region filter.
- **RT-002:** registered `text/event-stream` route uses the same capability and bearer-authenticated principal; source sends `snapshot`, `delta`, and `heartbeat`, and closes at JWT expiry. The stream writer does not consume `Last-Event-ID` or keep replay history despite the contract's resume description. Frontend reconnect uses bounded backoff and a new Backend snapshot; lossless delivery is not claimed.
- Source review and Frontend build do not establish deployed CORS, dependency health, role scope, or live API behavior. Runtime remains `NOT_TESTED`.
