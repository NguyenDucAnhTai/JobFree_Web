# Authentication and Authorization Architecture

## Backend evidence

`InternalAuthenticationExtensions.cs` configures an asymmetric Supabase Admin JWT scheme, validates issuer, audience, lifetime, signature and RS256/ES256 only, with zero clock skew; it disables token persistence and detailed token errors. `/v1/internal` group requires the internal authorization policy. `CapabilityFilter` checks the current principal snapshot, records denied access, fails closed with 503 if audit recording fails, and returns 403 when capability is missing. `InternalAccessService` and middleware/session implementation require deeper flow verification before claiming full revocation behavior.

`InternalAuthenticationExtensions.cs` XML summary explicitly says there is no `/login` or `/me`. The Backend API Contract defines `/v1/internal/session-context` as AUTH-002; after R2 fetch, local `develop` still equals `origin/develop` at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`, and no route/DTO/service is registered in source or reachable history. The supplied Backend clarification may refer to another unpublished baseline; keep AUTH-002 contract-only until that baseline is supplied or published. Do not invent it or use client-decoded claims as authority.

## P00-02 R2 baseline reconciliation

Authentication validates the Supabase Admin JWT, checks the current `auth.sessions` row and principal on each request, and loads current active roles and non-revoked capability grants from the Admin database (`InternalJwtEvents.cs:16-56`; `PrincipalRepository.cs:14-23`). The JWKS manager's public-key cache is distinct from RBAC state; inspected source contains no permission snapshot cache. Missing/expired session is rejected with 401, inactive principal with 403, and dependency failure with 503. This is static source evidence only; external sign-out propagation and deployed behavior remain unverified.

No `SessionContextEndpoints`, `SessionContextResponse`, or `SessionContextService` exists in the current branch, source tree, or locally reachable Git history. No Case list/detail/update endpoint or `CaseService` exists either. `AdminCaseRepository.cs:25-37` performs an unassigned-filtered aggregate count for the System Dashboard; this does not prove Staff record access or authorization. The Case entity's `AssignedPrincipalId` is a data field, not an authorization check. Keep Admin System, Staff, Admin Data and other module record scopes unverified unless endpoint-specific enforcement is inspected.

## Frontend evidence and target

The legacy `AdminAuthContext` loads a mock principal from `mockUsers`, defaults to the first mock user and persists an email in localStorage. The newer route guards read `useAuthStore`, gate on initialization and exact FE role strings, but no server permission context call is evidenced. Both are presentation controls, not authorization boundaries.

Target request sequence: establish identity using approved provider flow → validate live session/principal server-side → obtain authoritative effective capabilities through an approved Backend interface → resolve portal membership → enforce capability and resource scope at route/action and backend endpoint → check business-state preconditions → record audit. Every failure, unknown role/capability, stale/missing session or absent scope denies protected operation. Remove mock fallback from production integration phases only after fixtures are isolated.

## Scope and sensitive operations

The inspected business routes use `operations.dashboard.read`; route query has optional `regionId` for realtime but source evidence does not prove that region is an authorization scope. Financial maker/checker, PII break-glass, export, and staff-assignment scope exist in contracts/PRDs but are not implemented on the audited routes. Require explicit owner-approved contract and server enforcement before enabling UI controls. Separate visibility from execute/approve authority; prevent self-approval; preserve idempotency and do not retry an unknown financial result as a new command.

## P00-02 R1 authorization decision reconciliation

## P00 R4 replacement snapshot update (current)

The prior R1/R2 absence statements describe the obsolete `jobfree-admin` baseline and are superseded here. In the accessible `jobfree-admin-develop` archive snapshot, `Program.cs` registers `GET /v1/internal/session-context` (`AUTH-002`); `SessionContextEndpoints`, `SessionContextService`, and the response DTO are present. A successful response contains current actor/session identity, display name/email, status, database-derived roles/capabilities, and nullable `sessionNotAfter`; no token. The route requires the internal authenticated-principal policy but no additional business capability. Source tests cover 200 shape, missing token, inactive principal and removed principal; tests were not executed, and runtime status remains NOT_TESTED.

`InternalJwtEvents` validates the signed token identity/session claims and loads session and principal on every request. `PrincipalRepository` derives active roles and unrevoked capabilities from Admin DB relations (`principal_roles` → `roles` → `role_capabilities` → `capabilities`). JWT role claims are not the authorization source. This verifies the source design only, not database contents or deployed revocation behavior. The three static role IDs are `admin_system`, `admin_data`, `staff`; multi-role portal selection remains unresolved.

Case scope is verified only for Case: list, detail, event and write paths require `support.case.manage`; `CaseService` limits non-`admin_system` readers to their assigned cases, while `admin_system` can see all. Case writes also check visibility and relevant assignment/version/state/evidence rules. Do not apply this scope to other modules. Snapshot provenance and contract/source conflicts are documented in `phases/PHASE_00_REPORT.md` R4.

### Authority and session-context target

- Supabase Auth owns identity, password login, tokens, refresh and logout. It is not the business RBAC source. Do not read business roles from Supabase metadata or JWT claims, and do not query Supabase business tables from the Frontend.
- Backend Admin DB owns principals, role assignments and capability grants. Business data access stays behind JobFree Backend APIs.
- `GET /v1/internal/session-context` (`AUTH-002`) is the approved current-session permission-discovery target. Backend `docs/API-CONTRACT_v2.md` §AUTH-002 specifies a `200` envelope with `data` and `meta`, required `actorId`, `authSubject`, `sessionId`, `displayName`, `email`, `status`, `roles[]`, `capabilities[]`, and nullable `sessionNotAfter`; it returns no auth tokens. This is contract evidence, not a verified DTO.
- At Backend commit `dfd64eaa750fe77bac4101f3a66c41ded24481b0`, no `SessionContextEndpoints`, response DTO or service was found and the endpoint directory contains only analytics and realtime endpoint files. `InternalAuthenticationExtensions` says there is no `/login` or `/me`; that statement does not by itself disprove a distinct AUTH-002 route, but the route is absent from this source snapshot. Keep AUTH-002 `CONTRACT_ONLY` until route and DTO exist and are verified.
- Contract §AUTH-002 says the route needs an ACTIVE principal and no separate business capability. The user clarification agrees it does not require another business capability. This route policy remains contract/decision evidence because no route implementation exists.

### Verified Backend authorization path at the audited source commit

- `InternalJwtEvents.TokenValidated` requires one UUID `sub` and `session_id`, reads `auth.sessions`, checks `not_after`, configured session timebox and inactivity, then loads the principal for issuer + subject. Missing/expired session returns 401; absent or inactive principal is denied with 403 and audit. Dependency exceptions are returned as 503.
- `PrincipalRepository` joins `internal_principals`, active `principal_roles`, active `roles`, non-revoked `role_capabilities` and `capabilities`; it aggregates sorted role and capability arrays from current database rows. The code path has no permission cache. Runtime refresh/revocation behavior was not exercised.
- `CapabilityFilter` denies missing capability with 403 after recording a denial; audit failure returns 503. Backend authorization remains required for every business request; Frontend checks only control presentation and must fail closed.

### Required Frontend flow and unresolved policy

Sign in through Supabase Auth, obtain its access token, call AUTH-002 with Bearer auth, let Backend validate session and resolve principal/roles/capabilities, store the returned context in memory-backed app state, derive portal membership and capability navigation, and guard routes/actions using the same effective capabilities. Backend independently authorizes every request. Missing/failed context, 401, permission revocation, account suspension or 503 must not preserve stale privileged UI. Do not decode JWT role claims, use persisted permissions as authority, retry indefinitely, or retry sensitive mutations without idempotency/recovery evidence.

Backend repository aggregation and the `principal_roles` model support multiple distinct active roles structurally. Whether cross-portal combinations are allowed and how a multi-role user selects a portal remain unverified. An older Backend contract paragraph specifies automatic role ordering; the newer user decision prohibits first-role selection or privilege ordering and takes precedence for this audit. Product Owner must define portal selection. Case entity has `assigned_principal_id`, but no Case service/endpoint was found to verify Admin System versus Staff row access. Other module scopes, refresh-token-family revocation guarantees, global sign-out effects, and MFA/recent-authentication requirements remain unresolved.

The only current Case use found is the System Dashboard dispute aggregate: `SystemDashboardService` calls `AdminCaseRepository.CountDisputesAsync`, whose SQL counts all `public.cases` without an assigned-principal predicate. All three static role sets include `operations.dashboard.read`. This is evidence of aggregate behavior, not proof of a Case-record API or intended Staff/Admin Data scope; record it as a scope question and do not infer full Case access.

## R3 fail-closed implementation boundary

Supabase Auth remains the authentication provider; Backend Admin DB/session validation remains the authority for business principal, roles, capabilities and server-side access. AUTH-002 is still contract-only on the verified Backend baseline and is an external blocker, not a disproven clarification. Phase 01 generic transport and token-injection interfaces do not require AUTH-002 to be live. Phase 02 contract-driven types, session/error lifecycle and test-only permission fixtures are separable from live verification. In production, missing/failed Session Context, revoked/suspended sessions or unknown capability/scope must fail closed; never fall back to mock principal, role, permission or financial data. Runtime verification remains blocked until Backend owner publishes the endpoint and supplies a non-production runtime/identity.

## Phase 02 R4B current checkpoint

The current FE implementation remains fail-closed and requires a single supported role from AUTH-002. The previous P00 R4 Backend source audit established that AUTH-002 is registered and returns the listed current principal/context; it also observed Backend role assignments are structurally multi-valued. Thus single-role product policy is confirmed for FE routing, while Backend enforcement is unresolved. No runtime identity or effective capability was verified in R4B. Current contract/snapshot and runtime gaps are recorded in `phases/PHASE_02_REPORT.md`.
