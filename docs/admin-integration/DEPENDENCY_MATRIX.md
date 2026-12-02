# Dependency Matrix

| Work | Depends on | Blocking condition | Safe parallel work |
|---|---|---|---|
| Phase 01 API foundation | Audited clients, API contract and build split | Choose one internal HTTP foundation; error/auth/date/money contract not reconciled | Typed inventory and contract comparison. |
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
