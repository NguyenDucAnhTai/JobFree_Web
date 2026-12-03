# Security Findings

| ID | Severity | Evidence / status | Risk | Remediation / owner / gate |
|---|---|---|---|---|
| SEC-001 | Critical / confirmed in legacy FE tree | `src/admin/context/AdminAuthContext.tsx` defaults to first mock user and localStorage session; `src/admin/AdminApp.tsx` mounts protected-looking routes without route capability guards. | Demo identity can expose privileged UI if this entry is deployed. Frontend guard is not security boundary. | Isolate/remove mock auth from production build and route through server-validated auth; Frontend+Security owner, Phase 02/03 gate. |
| SEC-002 | High / confirmed mismatch | Backend roles are lowercase fixed values; FE uses uppercase `ADMIN_SYSTEM`, `ADMIN_DATA`, `CUSTOMER_SUPPORT`; Backend has `staff`, no `CUSTOMER_SUPPORT`. | Wrong role mapping can deny intended access or show wrong portal; unsafe mapping could elevate. | Explicit mapping decision, fail closed for unknown role; Product/Security, Phase 02. |
| SEC-003 | High / confirmed design blocker | No registered session-context endpoint; current main FE guards use role state; legacy localStorage token path. | Stale/untrusted client permission context and incomplete logout/revocation UI behavior. | Approve permission discovery mechanism and secure token/session lifecycle; Backend/Auth owner, Phase 02. |
| SEC-004 | High / unverified resource scope | Current endpoints have region filter but no source-verified per-region scope check shown in endpoint definitions; contracts define sensitive scopes. | Horizontal access to jobs/users/regions/finance if later endpoints omit object-level checks. | Require server-side scope policies and cross-scope denial tests per feature; Backend/Security, Phases 05–14. |
| SEC-005 | High / contract-only control | PRDs/contracts describe maker-checker, PII break-glass, export governance and financial idempotency; audited current routes do not implement these operations. | Enabling UI based on mock/contract alone could present unsupported or unsafe actions. | Keep disabled until server enforcement, audit and tests exist; feature owners, Phases 06/09/10/12/13. |
| SEC-006 | Medium / contract gap | RT-002 reconnect behavior differs from documented replay behavior; `api-checklist.md` notes missing reconnect/token-expiry tests. | Realtime data gaps or stale display; token expiry lifecycle uncertainty. | Align replay semantics and test expiry/disconnect; Backend+QA, Phase 14. |
| SEC-007 | Medium / runtime unverified | JWT configuration is strict in source; live JWKS, DB session revocation, audit dependency and production config were not exercised. | Static source cannot establish operational fail-closed behavior. | Safe non-production runtime tests, no production access; Backend/Security, Phase 16/17. |
| SEC-008 | NOT_REPRODUCED at R2 baseline | Current `src/routes/router.const.ts:1-38` defines every route group referenced by Admin, Support, auth and guards; R2 reused the successful full build for the unchanged application source snapshot. | The R0 static mismatch claim is not supported by current source/build evidence. | Correct the prior finding; reopen only if a future baseline reproduces the mismatch. |
| SEC-010 | Addressed for shared API transport in Phase 01; auth remains open | `src/admin/services/apiClient.ts` no longer reads `admin_token`, generates universal idempotency keys, or advertises mock fallback. `src/api/admin/adminApiClient.ts` requires an injected token and constrains origin/path. | Untrusted persisted token use and unsafe blanket mutation semantics are removed from this transport; Admin demo-session storage and production auth remain separate unresolved risks. | Phase 02 must supply a secure session token provider, revocation handling and authorization context; retain endpoint-specific idempotency only when its contract requires it. |

No exploit or live API request was performed. `.env` and secret values were not read or copied. Severity is a planning classification and should be confirmed by the security owner.

### Phase 01 transport check

The shared client fails before network dispatch when the provider returns no token, prevents caller-provided `Authorization` from overriding the provider token, disallows absolute/external and repeated-prefix endpoint paths, and sets `withCredentials: false`. Error messages are generic; raw response data is retained only on the programmatic error object for controlled handling and must not be rendered directly. Cross-origin redirect behavior and live session revocation were not runtime-tested. These checks do not resolve the legacy Admin mock-auth/session risks in SEC-001/SEC-003.

## P00-02 R1 disposition

| Finding | R1 evidence and disposition |
|---|---|
| SEC-003 | **OPEN.** The user decision now identifies AUTH-002 as the authoritative permission-discovery target. Backend contract defines its response, but audited source commit `dfd64eaa750fe77bac4101f3a66c41ded24481b0` has no registered route/DTO/service. Frontend still has no confirmed endpoint call. Keep the fail-closed requirement; do not substitute decoded claims or stale local permissions. |
| SEC-007 | **OPEN / runtime unverified.** Source checks JWT/session/principal and live grants in the request authentication path; this is static implementation evidence only. Supabase sign-out/revocation propagation, refresh-token-family behavior, live dependency failures and production settings were not exercised. |
| SEC-009 | **OPEN / owner decision.** MFA or recent-authentication requirements for sensitive operations were not verified in the inspected Backend source or API contract. Do not assume none is required. |

SEC-004 remains **OPEN / unverified scope**. Additional source evidence: all three static roles include `operations.dashboard.read`; System Dashboard endpoints use that capability, and the dispute aggregate reads all cases without an assigned-principal filter. This may expose aggregate counts across role/portal boundaries, but intended data scope is not established by the current PRD/contract evidence here. Treat as a potential scope issue, not a confirmed unauthorized disclosure; obtain Product/Backend scope decision and test before using the aggregate in a Staff or Admin Data surface.

No source code, Backend files, database, or live API was modified or exercised for this audit update.

## P00-02 R2 source reconciliation

After a successful fetch, local `develop` equals `origin/develop` at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`. Source and reachable history still contain no AUTH-002 implementation. The clarification/source discrepancy remains open as `ALIGN-003` / `SEC-003`; ask the Backend owner to identify the published branch/commit containing the named files. This finding does not prove an exposed production route or runtime failure.

`AdminCaseRepository.cs:25-37` counts matching cases for a dashboard aggregate without `assigned_principal_id` filtering. No Case list/detail/update API exists in this source baseline. Keep `SEC-004` open as a scope-policy question and potential aggregate-scope concern; do not label it a confirmed record-level authorization breach. Scope runtime tests could not be run: Case routes and a known non-production fixture/account were not available.

## R3 UI action/security boundary

The 235 source occurrences map to 166 semantic IDs. None makes an evidenced live business API call. Do not enable finance, PII, IAM, assignment, or case controls in production based on local/mock behavior. Break-glass modal source currently invokes its callback with hardcoded demo values (`'test'`, `'123'`, 15 minutes); this is not authentication or authorization and must never be treated as a valid credential path. Production break-glass requires server-side identity verification, approved recent-auth/MFA policy, explicit capability and resource scope, audit trail, expiry/revocation and negative tests. This is a confirmed unsafe demo behavior if exposed beyond isolated mock UI; Frontend + Security owner, Phase 02/06. Financial operations remain subject to SEC-005 and must fail closed on unknown outcomes; no payout, refund, release or reconciliation action is validated by this audit.

## P00 R4 source update

Earlier findings that AUTH-002 and Case routes are absent apply only to the obsolete snapshot and are superseded. The replacement source contains AUTH-002 and Case-specific assignment scope checks. This closes source availability only: no Backend tests/runtime/database were exercised; Frontend has not wired AUTH-002; external revocation and active production grants remain unverified. Case scope must not be generalized to other modules. 21/178 contract IDs have no route in the replacement source; keep affected controls unavailable until their owning endpoint and enforcement are verified.
