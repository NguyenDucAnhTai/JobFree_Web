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

## Phase 03B R0 — current Backend snapshot reconciliation

The user-designated extracted source is `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`; it has no `.git` metadata. Archive comment `7b319357f25add155a76af4ec9d86148eb2ca99a` was supplied with the task but cannot be bound to this directory, so no Git HEAD or archive match is claimed. The separate Identity Review OpenAPI file SHA-256 is `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`.

Read-only inspection found 161 unique named endpoint IDs under the API endpoint tree. The three Identity Review IDs are newly represented in the Frontend registries. Inventory reconciliation after this addition is 184 unique Frontend IDs versus 161 Backend named IDs: 36 Frontend IDs are not named in the current Backend tree; 13 Backend IDs remain absent from Frontend inventory (BNR-001–004, PRM-001, WDR-001–008). Do not interpret ID lists alone as a complete contract audit. Other source modules have changed since the previous inventory baseline and need a separate reconciliation checkpoint.

IDR-001 is a masked GET queue with cursor/limit/status/role inputs; IDR-002 is a reason-required sensitive reveal with `Cache-Control: no-store`; IDR-003 is approve/reject with UUID `Idempotency-Key`, reject reason and conflict handling. All three require `verification.review`; source service inspection shows audit-before-command for reveal/decision. These are source/contract findings only; no live call or ID data was accessed. Frontend integration remains not started; Phase 03B adds only route preparation.

## Admin Data Reports (EX-001/002/004/007/008) — API layer only

Only the API layer exists: `src/features/admin-data/reports/` (`reportsService` over the shared `adminApi`, zod schemas, parser, EX-002 query builder, `useAdminResource` hook). No page, route or menu: the screen belongs to the UI owner, who must gate it by `analytics_export.governed`. Every response is checked with a strict zod schema; drift surfaces as `invalid-response` / `ERR_CONTRACT_MISMATCH` with the response `traceId`, never as substituted data. Source routes were inspected in `JobFreeAdmin.Api/Endpoints/Exports/`; no live request has been observed yet.

| Finding | Evidence | Current behavior | Proposed resolution / owner |
|---|---|---|---|
| ALIGN-RPT-01 | No seed for `report_types` found in the Admin backend source | EX-001 likely returns an empty list locally, so a report-type filter would have nothing to offer | Backend/PO: provide a registry seed or confirm which report types exist |
| ALIGN-RPT-02 | Report DTO timestamps are C# `DateTime` | If a value is serialized with `Kind=Unspecified` the JSON has no offset; the contract requires an Instant with `Z`/offset, so FE rejects it as `invalid-response` | Backend: serialize as UTC/`DateTimeOffset`; FE will not relax the schema without a contract change. Verify on first runtime run |
| ALIGN-RPT-03 | Contract defines schedule `weekday` as 1..7 without naming day 1 | Schema keeps the raw number; the UI must not guess Monday/Sunday | PO/Backend: state the ISO mapping in the contract |
| ALIGN-RPT-04 | EX-003 (create export), EX-005 (download), EX-006 (cancel), schedule POST/PATCH | Not wired; only the five read routes have services | PO: confirm scope and approval flow before wiring write endpoints |
| ALIGN-RPT-05 | Runtime | Backend now runs locally with CORS for `http://localhost:5174`; no live call observed yet (no page consumes the services) | Run with a configured backend and an `admin_data` account holding `analytics_export.governed`, then flip RuntimeVerificationStatus |
