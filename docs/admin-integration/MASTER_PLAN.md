# JobFree Admin Full API Integration — Master Plan

**Program:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2` · **Phase 00:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P00` · **Revision:** R0

## Approved sequence and evidence-based refinement

| Phase | Approved name | Scope refinement / gate |
|---|---|---|
| 00 | Full API Audit + Role/Capability Matrix + Portal Architecture | Audit inventories and boundaries; independent review. Current delivery is partial; no Phase 01 start. |
| 01 | Shared API Foundation & Business Module Architecture | Reuse `src/api/axios.config.ts` / `httpClient.api.ts` after contract gaps are resolved; establish typed internal transport, errors, cancellation and date/money serialization. No new client/library until assessed. |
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
- Phase 02 authorization/discovery decisions gate protected integrations; do not use static mock roles as production authority.
- Phase 03 depends on stable identity/capability context and route compatibility plan.
- Business phases can proceed independently only where their endpoint, permission and portal prerequisites are verified.
- Financial execution remains blocked until ownership, dual control, idempotency, reconciliation and unknown-result handling are evidenced.
- Phase 15→16→17 are coverage, security/E2E, and release gates respectively.

## Scope rules

Use `API_INVENTORY.csv`, `API_INTEGRATION_MATRIX.csv`, `FRONTEND_SCREEN_INVENTORY.csv`, `UI_ACTION_INVENTORY.csv` as evidence registries; unresolved rows must be closed with source evidence before their implementation phase. Expected file scope is limited to the current Admin feature and shared Admin API/auth infrastructure under `src/admin`, `src/api`, `src/routes`, and `src/pages` as approved by future phase tasks. Never change public behavior, backend contracts, schemas, or roles without their owning approval.
