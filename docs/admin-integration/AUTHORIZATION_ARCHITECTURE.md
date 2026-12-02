# Authentication and Authorization Architecture

## Backend evidence

`InternalAuthenticationExtensions.cs` configures an asymmetric Supabase Admin JWT scheme, validates issuer, audience, lifetime, signature and RS256/ES256 only, with zero clock skew; it disables token persistence and detailed token errors. `/v1/internal` group requires the internal authorization policy. `CapabilityFilter` checks the current principal snapshot, records denied access, fails closed with 503 if audit recording fails, and returns 403 when capability is missing. `InternalAccessService` and middleware/session implementation require deeper flow verification before claiming full revocation behavior.

`InternalAuthenticationExtensions.cs` XML summary explicitly says there is no `/login` or `/me`. The Frontend API Contract proposes `/v1/internal/session-context` as AUTH-002 but marks it as requiring a new Backend decision; no such route is registered in the audited commit. Do not invent it or use client-decoded claims as authority.

## Frontend evidence and target

The legacy `AdminAuthContext` loads a mock principal from `mockUsers`, defaults to the first mock user and persists an email in localStorage. The newer route guards read `useAuthStore`, gate on initialization and exact FE role strings, but no server permission context call is evidenced. Both are presentation controls, not authorization boundaries.

Target request sequence: establish identity using approved provider flow → validate live session/principal server-side → obtain authoritative effective capabilities through an approved Backend interface → resolve portal membership → enforce capability and resource scope at route/action and backend endpoint → check business-state preconditions → record audit. Every failure, unknown role/capability, stale/missing session or absent scope denies protected operation. Remove mock fallback from production integration phases only after fixtures are isolated.

## Scope and sensitive operations

The inspected business routes use `operations.dashboard.read`; route query has optional `regionId` for realtime but source evidence does not prove that region is an authorization scope. Financial maker/checker, PII break-glass, export, and staff-assignment scope exist in contracts/PRDs but are not implemented on the audited routes. Require explicit owner-approved contract and server enforcement before enabling UI controls. Separate visibility from execute/approve authority; prevent self-approval; preserve idempotency and do not retry an unknown financial result as a new command.
