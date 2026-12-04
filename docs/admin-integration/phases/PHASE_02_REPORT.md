# Phase 02 — Authentication and Authorization Integration

## Execution status

**State: REVIEW_REQUIRED / PARTIAL**  
**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P02`  
**Revision:** R3  
**Base:** `97e0caa1103c0f1675f36b79f5995400fbc564c3`  
**Branch:** `feat/admin-auth-rbac-integration`

The local implementation connects the existing login flow to Supabase Auth and verifies the resulting identity and permissions through Backend `GET /v1/internal/session-context` (AUTH-002). R3 addresses the independent review's local authorization, race, request-isolation, and policy-documentation findings. No Backend source, schema, database, public page, or business API was changed.

## Implemented

- Added the approved `@supabase/supabase-js` SDK and used a dedicated Admin client with persistent browser session handling and token refresh.
- Added strict fail-closed configuration validation for the Admin API origin, Supabase project-root URL, and public key format. No secret key is accepted.
- Added Zod validation of the AUTH-002 envelope and principal. Identity must match the Supabase subject and exactly one supported Backend role must be present; empty, multiple, inactive, or unknown roles fail closed.
- Connected login, session restoration, sign-out, and role guards to the verified principal. Capability helpers use the Backend capability list; no JWT role claim is trusted.
- On 401, refreshes the session and revalidates AUTH-002 without replaying the failed business request. On 403, refreshes the authorization context without globally signing out.
- Clears local authorization immediately during sign-out. Global sign-out failure falls back to local sign-out and presents a safe notice.
- Cancels outstanding Admin API requests when the session ends or the account/role/capabilities change.
- Restricts SDK-token bootstrap to AUTH-002 while the current session is being verified; business requests require a current verified authorization context.
- Requires guards and capability helpers to reject unverified or expired authorization; serializes auth mutations and fences persisted SDK sessions after logout failure.
- Refreshes authorization only for 401 or Backend `CAPABILITY_REQUIRED`; unrelated 403 responses are not assumed to be capability failures, 503 is handled as unavailable, and failed business requests are never replayed.
- Kept existing login layout and legacy Admin mock services unchanged.

## Environment and runtime

The existing tracked `.env` had been modified before R3. R3 changed only the `VITE_ADMIN_SUPABASE_URL` path to the project root, preserving the host/project reference, public key, and Render API origin. Its values are not reproduced. No Vite mode override files (`.env.local`, development/admin/production variants) exist. The tracked file contains no variable/value patterns indicating service-role, secret/private key, password, or access/refresh token material; it must remain out of commits and Git history.

The configured Backend host is the supplied Render deployment. Read-only GET requests to documented `/health/live` and `/health/ready` timed out with a `TaskCanceledException`/socket-timeout exception chain. A manual OPTIONS preflight from `http://localhost:5173` to `/v1/internal/session-context` returned HTTP 204 and allowed the exact origin, GET, and Authorization header. This verifies preflight headers only; it does not prove browser request success or Backend readiness. No login credentials or financial requests were used.

The user confirms the three Supabase accounts and their roles are provisioned. This is user-reported setup, not runtime verification. `SINGLE_ROLE_POLICY=CONFIRMED`, `PORTAL_SELECTION=NOT_SUPPORTED`, `PORTAL_SWITCHING=NOT_SUPPORTED`, `BACKEND_SINGLE_ROLE_ENFORCEMENT=UNRESOLVED`, and `FE_INVALID_ROLE_ARRAY_HANDLING=FAIL_CLOSED`. Backend source still permits/returns role arrays; that source discrepancy is not an unresolved product decision and was not changed in this Frontend task.

## Verification

- Complete Foundation/authentication tests: **44 passed, 0 failed** (`node --test` over Admin API, auth configuration/schema, and auth-store suites).
- `npm run build`: **PASS** (TypeScript, public Vite build, and Admin Vite build). Both Vite builds report the existing ~863 kB main-chunk warning.
- `npm run lint`: **FAIL on existing baseline**, 11 errors across 7 untouched `src/admin/` files; no error reported in Phase 02-owned files.
- Targeted ESLint for Phase 02-owned source files: **PASS** (`npx eslint` on seven changed auth/API/guard files).
- `git diff --check`: **PASS**.
- Render health GET: **TIMEOUT**; CORS OPTIONS preflight: **PASS (HTTP 204)**; live login/AUTH-002/role routing/session restoration: **NOT_RUN** because health requests did not complete.

## Changed scope

Auth integration files under `src/features/auth/`, `src/stores/auth.store.ts`, Admin API session-boundary configuration, login and role guard wiring, the internal logout control, auth tests, and SDK lockfile changes. Earlier unrelated Phase03A UI/docs changes and the pre-existing `.env` modification remain in the working tree and were preserved. No files were staged or committed.

## Remaining risks and decisions

1. Render health endpoints timed out; retry runtime verification after the service is reachable.
2. Backend source role-array enforcement remains unresolved despite the confirmed Frontend single-role policy.
3. npm audit reports 22 vulnerabilities (10 moderate, 11 high, 1 critical). Vulnerable package versions inspected in the lockfile were already present at baseline. Critical `cross-spawn` is development-only under ESLint; high advisories also affect production Axios, React Router, and Zod. No unrelated dependency was upgraded without approval.
4. Phase 03A Login UI remains subject to its independent review; this task reused it without redesign.

## R3 finding dispositions

| Finding | Disposition | Evidence |
|---|---|---|
| P02-ENV-01 | RESOLVED | Supabase URL root shape passes; project host/key/API origin preserved; no Vite mode override files found. |
| P02-01 | RESOLVED | AuthGuard, RoleGuard, GuestGuard require current verified authorization and display loading while state is transitioning. |
| P02-02 | RESOLVED | Capability helpers require authenticated, unexpired context; `hasAny([])=false`; `hasAll([])=true` only when authorization is current. |
| P02-03 | RESOLVED LOCALLY | Generation checks, serialized auth mutations, session/token identity checks, logout fencing, and deferred-promise tests. |
| P02-04 | RESOLVED LOCALLY | Only AUTH-002 receives bootstrap token access; business API requires verified state; stale responses are cancelled/rejected. Browser runtime remains unverified. |
| P02-05 | RESOLVED LOCALLY | 401 and actual `CAPABILITY_REQUIRED` trigger bounded/deduplicated context refresh; other 403/503 do not; no request replay. |
| P02-06 | RESOLVED | Current single-role policy documented; Backend source discrepancy retained as unresolved implementation evidence. |
| P02-07 | RESOLVED LOCALLY | All 44 local regression/lifecycle tests pass; live login and browser guard tests remain not run. |
| P02-08 | REVIEW REQUIRED | Exact npm audit output: 22 baseline findings; critical dev-only cross-spawn plus vulnerable production dependencies; no automatic fix. |

**Request:** independent review of Phase 02 R3. Stop before Phase 03B or Phase 04.

## R4A — Login error visibility fix

**State: REVIEW_REQUIRED / PARTIAL** — this addendum preserves the R3 record above. No browser-control tool, live credential, or Backend mutation was used for R4A.

- Root cause: the guest route replaced its `Outlet` with a loading screen while a user-initiated login awaited AUTH-002. That unmounted the form before its error could be rendered. `GuestGuard` now keeps guest content mounted during `authenticating` and `verifying-login`; initial session restoration still shows loading. Protected guards remain in a loading/blocked state until AUTH-002 succeeds.
- `src/stores/auth.store.ts` exposes the explicit `verifying-login` state and maps safe Backend 500 verification failures to `authorization-unavailable`, preserving only a sanitized trace ID. `src/features/auth/admin-auth.service.ts` identifies invalid credentials by the Supabase `invalid_credentials` code and maps other login/role failures without displaying raw exceptions. `AdminLoginForm` clears an old error on a new submit and keeps its alert visible. `Login.page.tsx` relies on the guard for the single post-verification redirect.
- Regression coverage includes the guest outlet lifecycle, safe login error mapping, service classification, AUTH-002 failure cleanup, state transitions, and the existing account-switch race. Full Node suite: **78 passed, 0 failed**. `npm run build`: **PASS** for TypeScript, Landing and Admin. Targeted ESLint on changed implementation/tests: **PASS**. Full `npm run lint`: **FAIL**, 11 pre-existing errors in 7 untouched legacy `src/admin/` files. `git diff --check`: **PASS** at the R4A checkpoint (line-ending warnings only).
- User-reported evidence (not independently observed): invalid password returned Supabase `invalid_credentials` HTTP 400 and previously showed no visible error. Correct password reached an HTTP 500 during login with trace ID `b818f0724c402b815b769c63f86d05bc`; the failing endpoint and exception were not identified. Do not interpret that 500 as a verified AUTH-002 response until the endpoint is confirmed.
- Browser/runtime retest: **NOT_RUN** (R4A explicitly forbids browser-control calls; no login credentials were supplied to this execution). Render readiness remains based on the earlier R3 timeout and is not re-tested here. Manual acceptance is still required for wrong-password visibility, preserved email, retry enabled, initial restore loading, no protected-content flash, and redirect only after a verified principal.
- Dependency remediation review: no package upgrades or installs. Lockfile audit remains 22 findings (10 moderate, 11 high, 1 critical); detailed current versions and conservative remediation gates are recorded in `DEPENDENCY_MATRIX.md`.
- Working tree contains earlier Phase 02/03A changes and a modified tracked `.env`; those were preserved and not read/copied. No files were staged, committed, or pushed.

### R4A finding disposition

| Finding | Disposition | Evidence |
|---|---|---|
| R4A-LOGIN-01 — submission error invisible after Supabase login | **FIXED LOCALLY; REVIEW REQUIRED** | Guest content stays mounted during user-initiated auth verification; helper and store tests pass; browser confirmation not run. |
| R4A-LOGIN-02 — distinguish credential rejection from verification/service failure | **FIXED LOCALLY; REVIEW REQUIRED** | Service/store tests cover invalid credentials and safe auth verification failure mapping; the user-reported 500 endpoint remains unidentified. |

**Stop condition:** request independent review of R4A. Phase 03B/04 is not started or authorized by this report.

## R4B — Authentication runtime recovery verification (current checkpoint)

**State: PARTIAL / REVIEW_REQUIRED.** User reports that Backend Authentication was fixed. This is user-reported status only. The configured environment values were inspected without printing them: the Admin API origin is HTTPS/root-formatted; the Supabase URL is an HTTPS `*.supabase.co` project root; a browser-safe publishable-key variable is present. No mode-specific `.env.*` override files were present (only `.env.example`); `scripts/dev.mjs` starts Vite modes `development` and `admin`.

Bounded unauthenticated requests to configured `/health/live`, `/health/ready`, and `OPTIONS /v1/internal/session-context` did not return HTTP responses in this execution environment (`HttpRequestException`). Therefore Backend health, CORS and live AUTH-002 remain UNVERIFIED here. No credentials, tokens or authorization headers were used. No account login was attempted because user passwords were not supplied to the execution environment; never paste them into chat or terminal output.

The current workspace does not contain the Backend repository's `docs/API-CONTRACT_v2.md`; the accessible source-of-truth evidence is the prior P00 R4 snapshot report, which records AUTH-002's registered `GET /v1/internal/session-context`, `{data,meta}` envelope and fields `actorId`, `authSubject`, `sessionId`, `displayName`, `email`, `status`, `roles`, `capabilities`, nullable `sessionNotAfter`. The current FE schema requires these exact fields, ACTIVE status, exactly one supported role, strict metadata, and matches `authSubject` to the Supabase user. This schema/source alignment is supported by the prior audit report, not newly verified against live Backend. Backend code snapshot previously allowed multiple role assignments; Frontend single-role fail-closed policy remains. Backend enforcement is unresolved.

Source inspection found no confirmed Frontend defect requiring code modification. Existing lifecycle, bounded refresh, cancellation/generation fencing, account-switch handling, restricted AUTH-002 bootstrap token, 401 recovery, selective CAPABILITY_REQUIRED refresh, resource-scope 403 handling, 503 availability, and global-logout behavior are implemented and covered by deterministic tests. Runtime behavior for all accounts, browser session restoration, token refresh, expiry, portal redirects and logout remains NOT_RUN.

The official Backend contract and existing inventory contain no matching `/v1/internal/identity-reviews` rows/IDs. They do contain separate `VER-001`–`VER-005` `/v1/internal/verifications` contracts, which must not be assumed equivalent. Exact IDs, capabilities, scope, DTOs, pagination, state/decision values, sensitive reveal rules, auditing, concurrency, idempotency and runtime implementation for the requested Identity Review endpoints are unresolved. No reveal/decision request was made and no CCCD data was accessed. Phase 07A is only a proposed prioritized sub-checkpoint; no implementation began.

### Runtime/manual verification still required

1. Start using `npm run dev` (script `scripts/dev.mjs`); this run did not print resolved ports or URLs, so check the Vite output locally rather than assuming the URL. Use a normal browser session.
2. With each authorized existing Admin System, Admin Data and Staff account, sign in and verify a successful `GET /v1/internal/session-context` before portal display. Confirm role-specific route, refresh restoration, wrong-portal rejection and logout. Do not send credentials, tokens, HARs or full payloads to chat.
3. In DevTools Network inspect only request method/path/status, response `data.actorId` (redact), `status`, role names, capability names, `meta.traceId` and safe error code; never copy the Authorization header, access/refresh token, email or identity fields. For a failure, send sanitized status and trace ID only.
4. Negative cases (bad password, unavailable provider/Backend, AUTH-002 401/403/500/503, malformed context, unknown/multiple roles) remain covered by local tests where applicable; browser reproduction was not performed.

R4B makes no Authentication source changes and does not accept Phase 03A visual work or start Phase 03B/07A.

## R4B final verification report

[C2C]

MESSAGE_TYPE: EXECUTION_REPORT
PROGRAM_ID: JOBFREE_ADMIN_FULL_API_INTEGRATION_V2
TASK_ID: JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P02
PHASE: 02
REVISION: R4B
STATE: REVIEW_REQUIRED / PARTIAL

WORKSPACE: `C:/Users/taing/OneDrive/Desktop/JobFree_Web`
BRANCH: `feat/admin-auth-rbac-integration`
BASELINE_COMMIT: `97e0caa1103c0f1675f36b79f5995400fbc564c3`
CURRENT_COMMIT: `97e0caa1103c0f1675f36b79f5995400fbc564c3`

BACKEND_RECOVERY_STATUS: USER_REPORTED_FIXED; current Backend checkout/source not accessible in this workspace for fresh inspection.
BACKEND_HEALTH_STATUS: BLOCKED; `/health/live` and `/health/ready` yielded `HttpRequestException`, no HTTP status.
CORS_STATUS: BLOCKED; OPTIONS yielded `HttpRequestException`, no HTTP status. Not a CORS denial response.
AUTH_002_CONTRACT_STATUS: PARTIAL; exact endpoint/DTO is recorded in prior P00 R4 snapshot report; current Backend contract file is absent here.
AUTH_002_RUNTIME_STATUS: NOT_RUN; no authenticated request or current HTTP response.

ADMIN_SYSTEM_LOGIN: NOT_RUN — no credentials provided to execution; no login attempted.
ADMIN_DATA_LOGIN: NOT_RUN — same.
STAFF_LOGIN: NOT_RUN — same.
ROLE_REDIRECT_STATUS: IMPLEMENTED_AND_LOCALLY_VERIFIED by source mapping and role/schema tests; live redirect NOT_RUN.
CAPABILITY_STATUS: IMPLEMENTED_AND_LOCALLY_VERIFIED; capabilities are accepted from validated Backend context, not JWT claims; live values NOT_RUN.
SINGLE_ROLE_POLICY_STATUS: Frontend rejects zero, multiple, or unsupported roles (local schema tests PASS); product policy confirmed.
BACKEND_SINGLE_ROLE_ENFORCEMENT: UNRESOLVED in prior source snapshot; no current Backend source/runtime proof.
LOGIN_ERROR_VISIBILITY: IMPLEMENTED_AND_LOCALLY_VERIFIED; browser confirmation NOT_RUN.
SESSION_RESTORATION: IMPLEMENTED_AND_LOCALLY_TESTED; live browser NOT_RUN.
TOKEN_REFRESH: IMPLEMENTED_AND_LOCALLY_TESTED with deduplication/cancellation; live provider NOT_RUN.
SESSION_EXPIRY: IMPLEMENTED_AND_LOCALLY_TESTED; live expiry NOT_RUN.
ACCOUNT_SWITCH: IMPLEMENTED_AND_LOCALLY_TESTED with stale-result fencing; live switch NOT_RUN.
HTTP_401_RECOVERY: IMPLEMENTED_AND_LOCALLY_TESTED; no failed business request replay.
HTTP_403_HANDLING: IMPLEMENTED_AND_LOCALLY_TESTED; only `CAPABILITY_REQUIRED` refreshes context; resource denial is not global logout.
HTTP_503_HANDLING: IMPLEMENTED_AND_LOCALLY_TESTED as unavailable, not invalid credentials.
GLOBAL_LOGOUT: IMPLEMENTED_AND_LOCALLY_TESTED; live global revocation NOT_RUN.
CROSS_TAB_STATUS: NOT_RUN; no live browser session.

CONFIRMED_DEFECTS: None found in current Frontend source inspection and existing deterministic regression tests.
FIXES_IMPLEMENTED: None in R4B; no defect was confirmed. Existing R4 UI and Authentication changes were preserved.

FULL_REGRESSION_TEST_COUNT: 86/86 PASS across 13 test files (`$files = @(rg --files src -g '*.test.mjs'); node --experimental-strip-types --test $files`).
BUILD_STATUS: PASS — `npm run build` exit 0 for TypeScript, Landing and Admin Vite builds; existing Vite `__dirname` and large-chunk warnings.
TARGETED_LINT: PASS — ESLint on Auth Store, Admin auth service/config/schema/client/form, login, guards, Admin routes, tests and API config/client; exit 0.
FULL_LINT: FAIL — `npm run lint` exit 1, 11 pre-existing errors across 7 untouched legacy `src/admin/` files.
SECURITY_AUDIT: BLOCKED — `npm audit --json` DNS error `ENOTFOUND registry.npmjs.org`; current advisory status unknown. `npm ls --depth=0` exit 0.
GIT_DIFF_CHECK: PASS — `git diff --check` exit 0. No staged changes. Existing modified/untracked files preserved; no Git history-changing operations.

PHASE_03A_UI_PRESERVATION: PASS by file scope; no Admin visual files changed in R4B.
PHASE_03A_VISUAL_ACCEPTANCE: PENDING; remains independently unaccepted.

IDENTITY_VERIFICATION_CONTRACT_READINESS: BLOCKED / INCOMPLETE. The authorized task names GET `/v1/internal/identity-reviews`, POST `/{submissionId}/reveal`, and POST `/{submissionId}/decision`, but supplies no endpoint IDs. Current workspace inventory/contract search has no matching route entries. Existing `VER-001`–`VER-005` refer to `/v1/internal/verifications` and related resources; they are not assumed equivalent. Capability matrix contains role-grant entries `verification.review`, `identity.masked.read` and `identity_data.break_glass`, but does not establish the required capability per requested endpoint or effective runtime grants. Resource-scope rules, request/response DTOs, pagination/filter names, submission states, decision values, reveal controls, audit requirements, concurrency/version, idempotency, errors and Backend implementation remain unavailable. Runtime NOT_RUN.
IDENTITY_VERIFICATION_CAPABILITIES: Per-endpoint requirement unresolved; role-grant rows are not endpoint authorization evidence.
IDENTITY_VERIFICATION_IMPLEMENTATION_STATUS: NOT_STARTED as required.
IDENTITY_VERIFICATION_REMAINING_BLOCKERS: Current official Backend contract/source and endpoint crosswalk required. No reveal/decision call or CCCD access occurred.

CHANGED_FILES: Documentation only in this R4B checkpoint: `phases/PHASE_02_REPORT.md`, `learning/PHASE_02_LEARNING_GUIDE.md`, `AUTHORIZATION_ARCHITECTURE.md`, `SECURITY_FINDINGS.md`, `DEPENDENCY_MATRIX.md`, `BE_FE_ALIGNMENT.md`, `INTEGRATION_PROGRESS.md`, `TEST_MATRIX.csv`. These paths may already contain prior uncommitted work; all was preserved.
DEPENDENCY_CHANGES: NONE.
PUBLIC_CHANGES: NONE.
BACKEND_CHANGES: NONE.
DATABASE_CHANGES: NONE.

ACCEPTANCE_CRITERIA_DISPOSITIONS:
- AC01 PASS — branch/HEAD unchanged; existing working tree preserved.
- AC02 PASS — current Auth implementation, API boundary, guards, routes and shell callers inspected.
- AC03 PASS — API URL and Supabase project-root URL shape valid; browser-safe publishable key present; values redacted; no mode-specific `.env` override found.
- AC04 BLOCKED — health endpoints produced no HTTP response.
- AC05 PARTIAL — DTO/source schema compared with prior P00 R4 snapshot evidence; live and current Backend contract file unavailable here.
- AC06 NOT_RUN; AC07 NOT_RUN; AC08 NOT_RUN — no credentials supplied; no account was used.
- AC09 PARTIAL — role redirects implemented/tested locally; live routing not observed.
- AC10 PARTIAL — Backend-derived capabilities validated locally; effective runtime grants not observed.
- AC11 PASS — zero/multiple/unknown roles fail closed; tests pass.
- AC12 PARTIAL — safe error visibility implemented/tested; browser runtime not observed.
- AC13 NOT_RUN; AC14 NOT_RUN — session restore/token refresh only deterministic local tests.
- AC15 PASS — stale auth response/account-switch fencing covered by tests.
- AC16 PASS — protected routes require current verified authorization by source and tests.
- AC17 PASS — bounded 401 recovery covered by deterministic tests.
- AC18 PASS — only capability-specific 403 refresh; no unrelated resource-denial logout/replay.
- AC19 PASS — 503 remains a service-unavailable path in tests/source.
- AC20 PARTIAL — local logout fencing tested; live global revocation not observed.
- AC21 PASS — full existing suite 86/86.
- AC22 PASS — full production build.
- AC23 PASS targeted ESLint; full lint FAIL on 11 legacy errors.
- AC24 BLOCKED — audit could not reach npm registry.
- AC25 PASS — R4 UI source preserved.
- AC26 BLOCKED — requested Identity Review contract endpoints not present/mappable in accessible artifacts.
- AC27 PASS — no sensitive identity data accessed.
- AC28 PASS — no Backend/database changes.
- AC29 PASS — no passwords/tokens/secrets printed or added to docs.
- AC30 PASS — no automatic phase advance; Phase 03B and proposed 07A are NOT_STARTED.

RUNTIME_EVIDENCE: unauthenticated health/CORS probes returned transport exceptions without HTTP status; this execution did not have login credentials. The user report that Backend Authentication is fixed is recorded as user-reported, not independently verified.
MANUAL_VERIFICATION_REQUIRED: Start the current dev environment with `npm run dev` and use the URLs Vite prints. The `scripts/dev.mjs` script creates Vite `development` and `admin` servers. This session's `npm run dev` did not produce output; `npm run dev:landing` reported an existing Vite lock at `http://localhost:5173/` (PID 10880), but direct HTTP probing from this execution environment failed. Use the actual local browser and check `/login`, `/admin-system/dashboard`, `/admin-data/dashboard`, `/cskh/dashboard` for authorized accounts only. Verify each redirect, refresh restore, wrong-role denial, safe login errors and logout. In DevTools inspect request path/status and only redacted `status`, role names, capability names and sanitized `meta.traceId`; do not share credentials, auth headers, tokens, email, full payloads or HAR files.
REMAINING_FINDINGS: Backend single-role enforcement unresolved; live runtime and three-account authentication not verified; Identity Review contract mapping unavailable; npm audit blocked; full lint has baseline legacy failures.
REMAINING_BLOCKERS: Backend network/source access and authorized manual account verification; authoritative Identity Review endpoint contract; independent review.

PHASE_03B_STATUS: NOT_STARTED.
PHASE_07A_STATUS: NOT_STARTED (proposed prioritized sub-checkpoint only).

**Priority handoff (no auto-advance):** Phase 02 R4B → Phase 03B (only after its prerequisite/review gates) → proposed Phase 07A Identity Verification → remaining Master Plan phases. Phase 03A user visual acceptance remains pending and is not closed by this Authentication checkpoint.

REQUEST: Independent review of R4B. Stop here; no Phase 03B or Phase 07A implementation.
