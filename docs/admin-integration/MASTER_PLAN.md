# JobFree Admin Full API Integration — Master Plan

**Program:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2` · **Phase 00:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P00` · **Revision:** R3

**Revision update:** R2 fetched the expected Backend `origin/develop`; local and remote are both `dfd64eaa750fe77bac4101f3a66c41ded24481b0`. Current source/reachable history still lack the clarified AUTH-002 and CaseService files. Static API inventory remains 178 contract IDs, 8 source-implemented business routes, 2 partially implemented health routes, and 1 conditional metrics record (181 inventory rows). Frontend route-constant risk is not reproduced; `npm run build` passed for TypeScript, landing and Admin bundles. Phase 00 remains partial and awaits independent review. `AUTO_ADVANCE` is disabled; no later phase started.

## Approved sequence and evidence-based refinement

| Phase | Approved name | Scope refinement / gate |
|---|---|---|
| 00 | Full API Audit + Role/Capability Matrix + Portal Architecture | Audit inventories and boundaries; independent review. Current delivery is partial; no Phase 01 start. |
| 01 | Shared API Foundation & Business Module Architecture | Reuse existing dependencies where practical; establish isolated Admin transport and typed request boundary. Exact endpoint DTO/date/money wire mapping remains contract-gated. |
| 02 | Authentication, RBAC, Capability, Resource Scope | Blocked on contract decision for permission/session discovery; backend JWT/session/capability enforcement is separate from FE mock auth. Define fail-closed UX and route/action gates. |
| 03 | Shared Admin Portal + Dedicated Staff Portal | One shared Admin shell for `admin_system` and `admin_data`; separate Staff presentation. Preserve public app boundary. Reconcile current legacy `/admin` and newer `/admin-system` routes before migration. |
| 04 | Role-aware Admin Dashboard | AN-020…AN-025 available in audited source for system dashboard; validate data contract and decide dashboard placement for Admin Data. |
| 05 | Job Operations for Admin and Staff | OPS routes remain contract-only in audited `develop`; dependency on backend implementation and approved assignments/region scope. |
| 06 | Permission-aware User Management | USR endpoints contract-only; PII grants, masking and account transitions require security/resource scope. |
| 07 | Verification & Incident Workspaces | CASE/VER endpoints contract-only; state, assignment and evidence policy gates. |
| 08 | Catalog & Business Policy | CAT endpoints contract-only; versioning and publish/approval boundaries. |
| 09 | Finance & Transactions | FIN read/command endpoints contract-only in audited commit; maker/checker, idempotency, UNKNOWN outcome and provider confirmation gates. |
| 10 | Payout & Financial Closing | FIN payout/period flows contract-only; separate approval/execution and reconciliation tests. |
| 11 | Admin Data Analytics within Shared Admin Portal | Admin Data UI components exist in FE but are mock-backed; API analytics coverage and resource scope must be reconciled. |
| 12 | Permission-aware and Resource-scoped Export & Reports | EX endpoints contract-only; scope, audit, retention and download URL protection required. |
| 13 | IAM, Role, Capability & Configuration | IAM/CFG contract-only except current role/capability definitions; fixed roles in backend, no dynamic roles unless approved contract changes. |
| 14 | Audit & Realtime | RT-001/002 source implemented with known contract/test gap; AUD endpoints contract-only. Verify reconnect semantics and authorization before release. |
| 15 | Full API, Portal & Permission Coverage Audit | Reconcile unique endpoint, screen, action, role, scope and contract coverage; zero unexplained omissions. |
| 16 | Cross-role E2E & Security Testing | Test Staff→Admin review, maker/checker and Admin Data read flows using non-production fixtures and real authorization boundaries. |
| 17 | Release Readiness | Build/lint/test, deployment configuration, runtime health, observability, rollback and security acceptance. |

## Dependencies and phase gates

- Phase 01 may proceed only after independent Phase 00 review and explicit authorization.
- Phase 02 depends on implementing and verifying AUTH-002, resolving multi-role portal selection, preserving the Supabase Auth versus Backend RBAC boundary, and defining fail-closed session/error behavior. Do not use static mock roles as production authority.
- Phase 03 depends on stable identity/capability context and route compatibility plan.
- Business phases can proceed independently only where their endpoint, permission and portal prerequisites are verified.
- Financial execution remains blocked until ownership, dual control, idempotency, reconciliation and unknown-result handling are evidenced.
- Phase 15→16→17 are coverage, security/E2E, and release gates respectively.

## R2 phase-scope evidence refresh

The approved phase count and scope are unchanged. This table updates each gate against the refreshed Backend `develop` baseline and current Frontend source; it does not authorize implementation.

| Phase | R2 evidence / gate |
|---|---|
| 00 | PARTIAL; independent review required. Counts, source discrepancy, route registry, and unresolved action evidence updated in the Phase 00 report. |
| 01 | BLOCKED for feature integration pending FE family-to-Backend endpoint crosswalk and transport/error/date/money mapping; Backend contract is primary authority. |
| 02 | BLOCKED pending published AUTH-002 source, runtime/session evidence, and Product Owner multi-role portal choice. |
| 03 | BLOCKED on stable auth context; current FE has Admin/Support route trees and no dedicated verified Staff portal. |
| 04 | Six System Dashboard endpoints source-registered; Frontend calls, DTO parity, data-source scope and runtime remain unverified. |
| 05 | Operations APIs contract-only in refreshed source; assignment and region scope need endpoint-specific enforcement evidence. |
| 06 | User APIs contract-only; PII masking, capability and record scope remain gates. |
| 07 | Case/verification APIs contract-only; no CaseService or list/detail/update route; assignment authorization is not source-verified. |
| 08 | Catalog/policy APIs contract-only; publish/version/approval behavior remains unverified. |
| 09 | Finance APIs contract-only; no live transaction or provider behavior was exercised. |
| 10 | Payout/closing APIs contract-only; dual-control and reconciliation verification remain gates. |
| 11 | Admin Data UI inventory remains mock-backed; no corresponding analytics API integration is confirmed. |
| 12 | Export APIs contract-only; resource scope, audit, retention and download protections remain unverified. |
| 13 | IAM catalog APIs contract-only; static role/capability definitions exist, but no dynamic management endpoints were found. |
| 14 | RT-001/RT-002 source-registered; replay/capability contract gaps remain; audit endpoints are absent; runtime not tested. |
| 15 | PARTIAL; 181 API inventory rows and 46 screen rows exist; 235 action occurrences are semantically reviewed and linked to 166 action IDs. |
| 16 | NOT_RUN; no authorized non-production runtime/fixture; local .NET SDK command is unavailable. |
| 17 | Frontend full build PASS; lint FAIL (11 existing Admin errors); Backend build/runtime and production readiness NOT_VERIFIED. |

All subsequent phases remain at their approved scope and are gated; `AUTO_ADVANCE=DISABLED`.

## Scope rules

Use `API_INVENTORY.csv`, `API_INTEGRATION_MATRIX.csv`, `FRONTEND_SCREEN_INVENTORY.csv`, `UI_ACTION_INVENTORY.csv` as evidence registries; unresolved rows must be closed with source evidence before their implementation phase. Expected file scope is limited to the current Admin feature and shared Admin API/auth infrastructure under `src/admin`, `src/api`, `src/routes`, and `src/pages` as approved by future phase tasks. Never change public behavior, backend contracts, schemas, or roles without their owning approval.

## R3 readiness clarification

Audit completeness is independent from implementation readiness. Phase 00 is `AUDIT_COMPLETE_WITH_LIMITATIONS` for independent review; program state remains `REVIEW_REQUIRED`, and no phase advances. Phase 01 generic API foundation is technically suitable for contract-driven work without live AUTH-002, subject to approved review/authorization; feature calls require the FE-family-to-Backend-contract crosswalk. Phase 02 planning may proceed contract-driven after authorization, while live auth/RBAC/scope verification remains blocked by AUTH-002 source/runtime, session evidence, and Product multi-role policy. See the R3 table in `phases/PHASE_00_REPORT.md`. The 18 approved phase IDs and objectives above are unchanged.

## Phase 01 execution update — R0 (2026-12-03)

The user authorized the Phase 01 shared transport and learning guide. The Frontend foundation is implemented for review using an Admin-only `VITE_ADMIN_API_ORIGIN` and the previously audited `/v1/internal` prefix. It has no automatic retries and requires a configured token provider before sending. No endpoint DTO or business API is marked integrated. The official Backend contract file and Backend clone were unavailable in this execution workspace, so response/error envelopes, trace fields, pagination, and endpoint-specific money/date serialization remain unverified. See `phases/PHASE_01_REPORT.md`; Phase 02 has not started.

## P00/P01 R4 current revision note

The approved 18-phase plan and phase IDs remain unchanged. Phase 00 R4 reconciles the replacement extracted Backend snapshot: 157/178 business IDs registered, 21 contract IDs absent, AUTH-002 source present, Case scope inspected only within Case, and runtime unverified. Phase 01 R1 adds contract-backed shared primitives and focused transport fixes; no business endpoint is integrated. Phase 02 remains gated on review, approved session lifecycle/token provider, runtime evidence, and portal multi-role policy. See the R4 Phase 00 and R1 Phase 01 reports.
