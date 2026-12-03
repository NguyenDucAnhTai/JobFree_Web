# Dependency Matrix

| Work | Depends on | Blocking condition | Safe parallel work |
|---|---|---|---|
| Phase 01 API foundation | Existing clients/build split; Backend API Contract is the approved primary integration specification | Generic Admin transport implemented; official contract file/Backend clone unavailable in this execution workspace, so exact envelope/error/date/money mappings remain open | Review `phases/PHASE_01_REPORT.md`; provide accessible contract before endpoint DTO or business integration. |

## R4 current override

The Phase 01 row above is historical R0 context. The replacement snapshot and `docs/API-CONTRACT_v2.md` are now accessible. Phase 01 R1 implements shared envelope/pagination, Problem Details and exact string money primitives; full endpoint DTOs remain phase-owned and ungenerated. Backend source has 157 route registrations, but runtime and feature integration remain unverified. AUTH-002 source exists; Phase 02 still depends on an approved Frontend session/token lifecycle, verified runtime, and explicit multi-role portal-selection decision. The Admin owner was not separately identified/approved in the task input; the user's explicit implementation authorization is recorded in the Phase 01 report and does not imply broader product policy approval.
| Phase 02 auth/RBAC/scope | Backend JWT/session implementation; approved permission discovery; FE auth store | No session context route in audited source; role mismatch | Threat model and test cases. |
| Phase 03 portal shells | Phase 02 principal/capability model; route compatibility decision | Current two FE trees; no Staff portal | Shell/navigation design and route inventory. |
| Phase 04 dashboard | AN-020…025 routes/services and dashboard DTO parity | Runtime/source dependency readiness not verified; FE API call not confirmed | DTO mapping and isolated UI fixtures. |
| Phases 05–10 operational/catalog/finance | Phase 01/02/03; corresponding Backend endpoints and state contracts | Endpoint implementation absent in audited `develop` for most IDs | Backend endpoint delivery and FE acceptance design can proceed independently with owner coordination. |
| Phase 11 analytics | Shared shell/auth; analytics endpoints; data source/money semantics | FE mock-backed; current backend has system dashboard subset only | View inventory and query contract reconciliation. |
| Phase 12 exports | Auth/scope, export contract, audit/download controls | No EX route in current source | Security and lifecycle design. |
| Phase 13 IAM/config | Authz foundation, fixed role policy, version/approval contracts | Dynamic role behavior conflicts with fixed backend roles | Review capability grants and approval rules. |
| Phase 14 audit/realtime | Phase 02; replay contract; audit endpoints | Only RT-001/002 present, known replay/capability note; AUD absent | RT contract/tests; backend audit route work. |
| Phase 15–17 | All prior feature phases | Coverage/security/runtime prerequisites | Test design can start early; release gate only after all evidence. |

No dependency on unrelated endpoint should block otherwise independent features. No live external services were required for this source-only audit.

## P00-02 R1 authorization dependencies

| Dependency | Evidence/status | Owner / gate |
|---|---|---|
| AUTH-002 implementation | Contract exists; route, DTO and service absent from audited Backend source commit. `CONTRACT_ONLY`. | Backend/Auth owner; resolve before Phase 02 auth integration. |
| Effective RBAC | Roles, capability registry, seed map and per-request DB resolution exist in source; live DB grants not checked. | Backend/Data owner; runtime verification in an approved non-production environment. |
| Multi-role portal policy | Repository supports role arrays; no product selection policy verified. Older contract ordering conflicts with newer decision. | Product Owner; decide before Phase 02/03. |
| Resource scopes | Case assigned-principal field exists but no Case API/service enforcement found; other modules unverified. | Backend/Product/Security; per-module evidence before each feature phase. |
| Session lifecycle | Source validates live session/principal/grants; global sign-out, refresh-family revocation and MFA/re-auth remain unverified. | Backend/Auth/Security; clarify before Phase 02 protected operations. |

These are unresolved dependencies, not authorization to start Phase 01 or Phase 02.

## R2 refreshed evidence

The Backend worktree is clean on `develop`; expected `origin` is correct; fetch succeeded and local/upstream remain equal at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`. No fast-forward was needed. Current `src` and locally reachable Git history do not contain AUTH-002 or CaseService. The clarification may identify an unpublished commit/other branch; Backend owner must provide/publish that source before the integration gate can be closed. Case APIs remain contract-only, so assigned Staff access and Admin System record access are not source-verified.

Explicit open questions:

| Question | Evidence/state | Required owner / phase dependency |
|---|---|---|
| AUTH-Q01: Can a principal hold multiple roles? | Backend repository returns role arrays and model permits multiple distinct assignments; production assignment constraints not runtime-verified. | Backend/Auth confirms constraints; Phase 02. |
| AUTH-Q02: How does a principal with Admin and Staff roles select a portal? | No source policy verified; older contract ordering is superseded by P00-02 R1. | Product Owner; before Phase 02/03. |
| AUTH-Q03: What resource scopes apply outside Case? | Not established; Case API/service absent. Dashboard aggregate scope also needs a decision. | Product + Backend per module before its implementation phase. |
| AUTH-Q04: Is auth documentation consistent with AUTH-002? | `admin-auth-keyless.md` and `proposal-role-management.md` not present in the clone; contract says `/login`/`/me` absent and separately defines AUTH-002, while registered source lacks AUTH-002. | Backend/Auth; keep open in Phase 00. |
| AUTH-Q05: What refresh-token-family revocation is guaranteed? | Not established by source inspection or runtime. Backend rejects a session when its auth.sessions row is missing/expired; external revocation propagation not verified. | Backend/Auth; before Phase 02. |
| AUTH-Q06: What MFA/recent-auth rules apply? | Not established in inspected source/contract. | Product + Security + Backend; before sensitive workflows and Phase 02. |

IAM-005/006/011 are contract-only read endpoints and remain assigned to Phase 13; they do not replace AUTH-002.

## R3 readiness split

| Work package | Contract-driven readiness | Live blocker | Owner / gate |
|---|---|---|---|
| Phase 01 generic API foundation | Technically ready for contract-derived transport/types/errors/query/pagination/cancellation and tests; no AUTH-002 runtime required | Family-to-endpoint crosswalk before feature integrations; existing 11 Admin lint errors are scheduled remediation, not Phase 00 fixes | Frontend/API owner; independent P00 review + explicit authorization |
| Phase 02 auth/RBAC planning | Session lifecycle/context types, capability state/guards, fail-closed errors and test-only fixtures can be planned | AUTH-002 route/DTO/runtime; revocation/suspension evidence; Product cross-portal multi-role decision | Backend/Auth + Product/Security; block live enablement |
| Phase 05–14 feature work | Contract-based screen states/tests may be prepared per endpoint | Backend implementations, exact capability/resource scope and runtime evidence by flow; finance additionally needs idempotency, maker/checker and UNKNOWN_RESULT | Owning feature + Backend; approve each phase gate |
| Phase 16 runtime/security | Test scenarios can be specified now | .NET SDK/runtime, safe non-production identity/data, collection/environment and endpoint availability | Backend/QA/Security |

Missing Session Context fails closed in production. Mock fixtures are test-only or explicitly isolated development-only; no silent production fallback or fabricated financial/auth success. See the R3 phase-by-phase acceptance table in `phases/PHASE_00_REPORT.md`.

### R4/R1 current gate

The replacement source and official Backend contract are now accessible; the prior access blocker is historical. Phase 01 R1 shared envelope, pagination, Problem Details and money types are implemented and locally tested. Business endpoint integrations remain gated per module: route registration is not proof of runtime readiness, and 21 contract IDs lack a route in the snapshot. Phase 02 depends on independent review, session lifecycle/token integration, safe runtime fixtures and a Product decision for multi-role portal selection.

### Phase 01 R2 targeted review

Money schemas now require literal `VND`, canonical integer strings and signed/unsigned int64 bounds; malformed input fails through Zod without uncaught `BigInt` conversion errors. Envelope fixtures cover the verified wrapper and both pagination styles without transport unwrapping. Phase 00 R4 is `ACCEPT_WITH_LIMITATIONS`; its runtime, provenance, missing-route and multi-role limits remain open. Session lifecycle and browser/cross-origin behavior remain explicit Phase 02/16 verification dependencies, not R2 implementation.
