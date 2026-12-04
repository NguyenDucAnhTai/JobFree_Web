# Phase 02 Learning Guide — Admin Authentication and Authorization

This guide describes the implemented Frontend behavior in Phase 02 R4A. Examples reflect repository source and contain no credentials.

## Implemented and runtime status

**Implemented:** Supabase sign-in and session restore, Backend AUTH-002 verification, one-role validation, verified capability checks, route guards, sign-out, bounded auth refresh, request isolation, and deterministic local tests.

**Runtime limitation:** documented Render health GET requests timed out. CORS OPTIONS preflight from `http://localhost:5173` returned HTTP 204 with the expected origin, method, and Authorization header, but this does not prove a browser request or Backend readiness. Live login and AUTH-002 were not run. Supabase URL is configured as a project root. Backend, database, migrations, account provisioning, and business API integrations were not changed.

### R4A: keep login errors visible during verification

**Implemented behavior:** `src/routes/guard/GuestGuard.route.tsx` uses `keepGuestContentMounted` from `src/routes/guard/guest-guard.util.ts`. Guest content stays mounted while a user-submitted login is authenticating or waiting for AUTH-002. This preserves the form's email/error state while preventing a loading replacement from removing the alert. Initial page-load restoration still shows loading. Protected route guards continue waiting until the Backend principal has been verified.

```ts
keepGuestContentMounted("authenticating"); // true: retain submitted form
keepGuestContentMounted("verifying-login"); // true: retain form while AUTH-002 runs
keepGuestContentMounted("verifying-session"); // false: initial restoration remains loading
```

`src/features/auth/admin-login-failure.ts` maps typed failures to user-safe Vietnamese messages and permits only a bounded trace ID. `src/features/auth/admin-auth.service.ts` recognizes invalid credentials using the provider error code rather than assuming every 4xx is a wrong password. `src/stores/auth.store.ts` models `verifying-login` explicitly and fails closed when authorization verification fails. The form clears stale error text on retry; it does not show raw exceptions.

**Verification:** unit/regression suites passed 78/78 and the build passed. Browser interaction was not run for R4A, so actual visual visibility, email retention, retry, initial restore, and no-protected-content-flash still require manual acceptance. A user-reported HTTP 500 trace was not tied to a confirmed endpoint and is not runtime evidence for AUTH-002.

## Architecture

```mermaid
flowchart LR
  UI[Login page and route guards] --> Store[Zustand auth store]
  Store --> Supabase[Supabase Auth client]
  Store --> Service[Admin auth service]
  Service --> API[Shared Admin API client]
  API --> Backend[GET AUTH-002 session-context]
  Backend --> Schema[Zod envelope validation]
  Schema --> Store
  Store --> Portal[One role-specific portal]
```

## Request sequence

```mermaid
sequenceDiagram
  actor User
  participant Page as Login page
  participant Store as Auth store
  participant Supabase
  participant API as Admin API client
  participant BE as Backend AUTH-002
  User->>Page: Enter credentials in browser
  Page->>Store: login(email, password)
  Store->>Supabase: signInWithPassword
  Supabase-->>Store: access token and subject
  Store->>API: GET session-context (bootstrap only)
  API->>BE: GET /v1/internal/session-context
  BE-->>API: envelope, principal, role and capabilities
  API-->>Store: response body
  Store->>Store: validate envelope, identity, role and expiry
  Store-->>Page: verified InternalUser
  Page-->>User: navigate to the mapped role portal
```

## Main components

### Configuration and Supabase client

**Files/functions:** `src/features/auth/admin-auth.config.ts` (`isBrowserSafeSupabaseKey`, `isValidAdminSupabaseConfig`, `isAdminAuthConfigured`); `src/features/auth/admin-supabase.client.ts` (`getAdminSupabaseClient`).

```ts
return url.protocol === "https:" &&
  url.hostname.endsWith(".supabase.co") &&
  url.pathname === "/" && !url.username && !url.password && !url.search && !url.hash;
```

This validation accepts a secure project-root URL and a browser-safe publishable/anon key. It rejects non-root URLs and service-role/secret keys. The tracked `.env` URL was corrected in R3 without changing its project host, public key, or Backend origin. Do not commit `.env` or expose its values.

**Engineering concepts:** fail-closed configuration, environment separation, and least privilege.

### Auth service and token provider boundary

**File/functions:** `src/features/auth/admin-auth.service.ts` (`adminAuthService.signIn`, `getSession`, `getSessionContext`, `signOut`); `src/features/auth/admin-supabase.client.ts` (`getAdminSupabaseClient`).

```ts
configureAdminTokenProvider(async () => {
  const { data, error } = await client!.auth.getSession();
  if (error) throw error;
  return data.session?.access_token ?? null;
});
```

The API transport obtains a token through this provider; UI components do not construct Authorization headers. AUTH-002 checks the Backend identity against the current Supabase subject. No role claim in a JWT is treated as authorization.

**Engineering concepts:** dependency inversion and an explicit trust boundary.

### Bootstrap-versus-business request policy

**File/functions:** `src/api/admin/adminApi.config.ts` (`isAdminApiRequestAllowed`, `configureAdminApiAuthorizationStateProvider`, `adminApi.request`).

```ts
return isSessionContext ? state === "bootstrap" : state === "verified";
```

The Supabase SDK may hold a session before the Backend has validated it. Only `GET session-context` is allowed during that narrow bootstrap state. Business calls are denied until the store has a current verified principal. Requests are also rejected if their session signal is aborted or the verified state ends before the response returns.

**Engineering concepts:** capability gating, state-machine boundaries, and response isolation.

### AUTH-002 schema and single-role policy

**File/functions:** `src/features/auth/admin-session-context.schema.ts` (`adminSessionContextEnvelopeSchema`).

```ts
if (data.roles.length !== 1 || !Object.hasOwn(roleMap, data.roles[0] ?? "")) {
  context.addIssue({ code: "custom", path: ["data", "roles"], message: "Expected exactly one supported internal role." });
}
```

The schema validates the envelope, active principal, identity fields, capabilities, trace metadata, role, and session expiry. `admin_system`, `admin_data`, and `staff` map to the existing internal roles. Empty, multiple, unknown, inactive, malformed, and expired contexts fail closed. Policy is confirmed: portal selection and switching are not supported. Backend source enforcement of one role remains an implementation discrepancy.

**Engineering concepts:** runtime validation at a network boundary and explicit policy mapping.

### Auth store and session lifecycle

**File/functions:** `src/stores/auth.store.ts` (`createAuthStore`, `initialize`, `login`, `logout`, `refreshAuthorization`, capability helpers).

```ts
const operation = ++generation;
rotateRequestScope();
set({ user: null, status: "authenticating" });
```

Each session operation carries a generation. A stale login, restore, or AUTH-002 response cannot overwrite a newer session. Auth mutations are serialized to avoid a pending sign-in racing a logout. Logout immediately clears app authorization; if remote or local SDK cleanup fails, a non-secret local-storage fence prevents the old SDK session from silently restoring app authorization until a fresh login succeeds.

`hasCapability` and `hasAnyCapability` return false unless authorization is current and unexpired. `hasAnyCapability([])` is false; `hasAllCapabilities([])` is true only while authorization is current. Backend capabilities remain authoritative; the Backend must still enforce each operation.

**Engineering concepts:** race-condition control, least privilege, and explicit empty-set semantics.

### Guards and portal routing

**Files:** `src/routes/guard/AuthGuard.route.tsx`, `RoleGuard.route.tsx`, `GuestGuard.route.tsx`, `role-redirect.util.ts`, and `src/routes/router.const.ts`.

During initialization, authentication, session verification, or logout, guards show `LoadingLayout`; protected children do not render. Once current authorization is verified, the role guard allows only the matching portal; an authenticated user opening another portal is sent to their own dashboard. The destinations are Admin System `/admin-system/dashboard`, Admin Data `/admin-data/dashboard`, and Staff `/cskh/dashboard`.

**Engineering concepts:** defense in depth and avoiding protected-content flashes. UI guards do not replace Backend authorization.

### 401, 403, 503, and cancellation

**Files/functions:** `src/api/admin/adminApi.config.ts` (`shouldRefreshAdminAuthorization`); `src/stores/auth.store.ts` (`handleApiAuthError`); `src/api/admin/adminApiClient.ts` (`request`, error normalization).

Only 401 and Backend `CAPABILITY_REQUIRED` trigger a bounded/deduplicated authorization refresh. Other 403 responses are not assumed to mean missing capability. AUTH-002 503/unavailability leaves no verified principal. Refresh never replays the failed business request, including mutations. Session changes cancel in-flight requests; late responses cannot be returned as current authorized results.

**Engineering concepts:** error classification, idempotency safety, cancellation, and stale-response isolation.

## End-to-end walkthrough: a future read endpoint

1. Confirm the exact endpoint, DTO, capability, scope, and errors in the approved API contract and Backend source.
2. Put the DTO and service in the owning feature; do not invent a route or response shape.
3. Call the shared `adminApi.request` with a relative path and optional `AbortSignal`.
4. Do not add the API origin or Authorization header in the feature; the configured client owns them.
5. Show loading, empty, unavailable, and error states explicitly. Capability visibility is only a UI affordance; Backend enforcement remains required.
6. Test allowed request policy, malformed response, 401/403/503 behavior, cancellation, no stale response, and no mutation retry.
7. Update the test matrix and integration status only after implementation evidence exists.

Illustrative example only; no business endpoint is implemented in Phase 02:

```ts
const response = await adminApi.request("GET", "verified-resource", { signal });
```

## Debug checklist

1. Check variable names/configuration shape without printing values; Supabase URL must be the project root.
2. Distinguish `unauthenticated`, `unavailable`, `access-denied`, and transport errors.
3. Never log the access token or password.
4. Inspect AUTH-002 status and safe trace ID when available.
5. Validate principal subject, active state, role, capability list, and session expiry.
6. Treat cancellation around account/session/role changes as expected isolation behavior.
7. Use local tests before live requests; label fixture results as mock-only.

## Exercises

1. Explain why Supabase sign-in alone does not authorize an Admin portal.
2. Add a schema test for an inactive principal.
3. Explain why an AUTH-002 response arriving after logout must be discarded.
4. Write a test proving a 401 does not replay a mutation.
5. Describe how to enforce single-role behavior without reading a JWT role claim.

## Review questions

1. Where does the shared client obtain its bearer token?
2. Why is a JWT role claim not the authorization source?
3. What does AUTH-002 verify?
4. Why validate the Backend response at runtime?
5. Which events cancel the session request scope?
6. Which 403 code causes authorization refresh?
7. What happens after a 401?
8. Why is the failed request not replayed?
9. Do Frontend capability checks replace Backend authorization?
10. Which runtime checks remain outstanding?

## Suggested answers

1. From Supabase SDK through the configured Admin token-provider boundary.
2. Backend AUTH-002 supplies the current principal and capability context; decoded claims are not trusted for authorization.
3. The Backend validates the current authenticated subject/session and returns the current role/capabilities.
4. Network data may be missing, malformed, expired, inactive, or unsupported.
5. Logout, account/session replacement, role/capability change, and expiry.
6. `CAPABILITY_REQUIRED`, the Backend code present in the source/contract evidence.
7. A bounded session refresh and AUTH-002 revalidation; no business request replay.
8. A mutation may have completed despite a lost response, and an automatic repeat may duplicate its effect.
9. No. The Backend must authorize each endpoint and resource.
10. Render readiness/login/AUTH-002 and actual browser CORS/navigation/session restoration; the OPTIONS preflight alone is insufficient.

## R4B — Current runtime evidence boundary

The current source still uses Supabase only for identity/session lifecycle and calls Backend AUTH-002 for the verified role/capability context. The FE schema matches the DTO fields documented in the prior P00 R4 Backend snapshot report. The Backend source contract file is not in this workspace, and live Backend health/CORS probes did not return HTTP statuses in this run. Consequently source tests are not live Authentication proof.

Configuration was validated without printing values: HTTPS API origin, HTTPS Supabase project-root URL, and browser-safe publishable key are present; no mode-specific environment override files were found. The complete Node suite passed 86/86. All three role logins, session restoration, token refresh and global logout require manual verification with existing authorized accounts. Never share passwords, tokens, Authorization headers, HAR files or unredacted response payloads.

For the manual procedure and exact unavailable-evidence notes, see the R4B section in `../phases/PHASE_02_REPORT.md`. No application source was changed in R4B because no new defect was confirmed.
