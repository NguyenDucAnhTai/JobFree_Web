# Integration Progress Baseline

**Phase:** 00 · **Delivery:** PARTIAL · **Independent verdict:** PENDING · **Phase gate:** CLOSED.

> Historical baseline above is retained for traceability; later verified checkpoints appended below supersede earlier status statements where they conflict.

**Phase 01 execution:** Generic shared transport is implemented and awaiting review; no business endpoint is integrated.

## Status definitions

Implementation status: `CONTRACT_ONLY`, `REGISTERED_PLACEHOLDER`, `PARTIALLY_IMPLEMENTED`, `IMPLEMENTED`, `DISABLED`, `REMOVED_OR_OBSOLETE`, `UNKNOWN`. Runtime, FE applicability, FE integration and E2E statuses are independent columns in the CSV inventories.

## Coverage snapshot

- Contract: 178 unique endpoint IDs parsed from Backend `docs/API-CONTRACT_v2.md`; after fetching expected `origin/develop`, source still has 8 business routes, 170 contract-only endpoint IDs, two health routes and one conditional metrics record (181 inventory rows total).
- Frontend supporting API contract: Draft Iteration 1 reserves 27 API family IDs for 27/27 P0 Master Traceability rows; it contains no detailed business endpoint routes. Per the approved R2 decision, Backend `API-CONTRACT_v2.md` is the primary endpoint specification. The FE draft's `/api/v2` and family reservations need a crosswalk to Backend `/v1/internal`; the authority decision is not open.
- Current server route mappings: 8 business endpoints plus `/health/live` and `/health/ready`; `/metrics` is conditional on configuration and runtime setting was not inspected. Runtime checks: 0. No source-present endpoint module was found unregistered.
- Frontend surface inventory: 42 Page/View components plus the login page and three embedded detail/PII surfaces = 46 records; none is a confirmed dedicated Staff Portal screen. Semantic route/screen coverage remains incomplete.
- UI action evidence scan: 235 JSX control/event occurrences including internal navigation and login surface; each now has an occurrence-to-semantic mapping, with behavior and classification from source handlers. Exact business endpoint/capability/scope mappings remain open where contracts or owner decisions are absent.
- Route registry: current `router.const.ts:1-38` defines the portal/auth/forbidden constants used by routes. The old R0 mismatch is not reproduced; full `npm run build` passed.
- Test planning registry: 366 planned rows including R1 AUTH-002, role-array and Case aggregate-scope cases; actual result remains NOT_TESTED.
- FE API integrations proven by feature call sites: none confirmed in the inspected scan; API clients exist. Pages rely on mock/local state; per-screen status requires exhaustive source read.
- Backend roles: 3; capabilities: 23. Static role grant sets: 23 AdminSystem, 2 AdminData, 16 Staff.
- Business flows: 3 source-backed read/health flows; full contract flows are not runtime verified; exhaustive flow counts are not asserted.

## Remaining work before review-ready

Complete per-endpoint schema and authorization comparison, per-screen state/action audit, exact flow and phase mappings, test/acceptance reconciliation, skill evidence, and runtime limitation evidence. See `phases/PHASE_00_REPORT.md`. Current report is not a readiness approval.

## P08 R0 update — catalog and business policies

- Added the guarded Admin System service catalog and a URL-tabbed business-policy page for priority tiers and cancellation policies. The legacy `src/admin/` app remains separate and unchanged.
- Source-audited and connected the 24 Phase 08 IDs: CAT-001–005, CAT-011–020, CAT-026–028, CAT-030–031, CAT-035–038. Inventory rows now identify FE routes/services and `UI_CONNECTED` or `PARTIALLY_CONNECTED`; deployed runtime remains `NOT_TESTED`.
- Read capabilities are `catalog_pricing_priority.manage` OR `operations.dashboard.read`; every write requires `catalog_pricing_priority.manage`.
- Financially material activation for priority fees and cancellation policy is blocked by unresolved Backend contract decision D-23. Draft, history and authorized impact preview do not imply activation approval.
- Backend provenance is the extracted `jobfree-admin-develop` snapshot carrying archive metadata `08983f558bbcf925feaa02e33719ea1cf93d7fc7`; no `.git` directory was present in the extracted snapshot.
- Build passed for both Vite modes. Automated tests and deployed API/runtime checks were not run. See `phases/PHASE_08_REPORT.md` and the P08 R0 execution handoff for remaining mutation-lifecycle limitations.

## P08 R1 update — safety revision

- Added a module-scoped, immutable, authorization-generation-bound intent registry for catalog writes and lifecycle commands. Uncertain dispatched writes remain blocked in-session; auth replacement clears private payloads, while reload/restart reconciliation remains a known limitation.
- Fenced list/detail/history/version reads by request revision and current auth generation, cleared displayed rows when authorization scope changes, and removed fallback rendering for failed details.
- Lifecycle commands now re-read aggregate head and target state before dispatch, keep aggregate `expectedVersion` distinct from target version, and validate exact receipt version/status. RESTORE expects head + 1; other actions expect the selected target version.
- Aligned service sub-service creation and cancellation-policy fields/enums to inspected Backend DTOs. Money remains string-based; date/time inputs are validated in the business timezone.
- CAT-014/CAT-019 financial activation remains blocked under D-23. No tests, live API calls, or consequential mutations were run. See `phases/PHASE_08_R1_REPORT.md` for dispositions and validation.

## P08 R2 update — preview and lifecycle safety

- CAT-015/CAT-020 impact previews are usable under their existing manager capability even while D-23 blocks activation. Lifecycle commands now fence resource/version/auth/confirmation state after abortable preflight reads and immediately before dispatch.
- A dispatched preview with an abort, timeout, network error, or invalid response keeps its in-memory intent unresolved. Backend persists preview records, but the inspected idempotency middleware validates UUID syntax only and offers no replay/reconciliation endpoint.
- Shared activation checks fail closed on D-23, unknown affected-job count, any warning, mismatched/expired preview, repriced committed work, or changed authorization.
- Shared Admin System/Admin Data sidebar now uses a dark JobFree treatment and capability-filtered functional groups. Routes and permission checks are unchanged. See `phases/PHASE_08_R2_REPORT.md`.
- Build, lint, targeted lint, and diff validation are recorded in the R2 report after execution. Automated tests and live API/browser verification were not run.

## P00-02 R1 update

- Decision boundary: Supabase Auth authenticates; Backend Admin DB owns business roles and effective capabilities.
- Backend source at `dfd64eaa750fe77bac4101f3a66c41ded24481b0` confirms 3 role IDs, 23 capability keys, seed grants, and per-authentication session/principal/grant resolution.
- AUTH-002 is fully described by the Backend contract but its route/DTO/service are absent from this source commit. Status remains `CONTRACT_ONLY`, not implementation- or runtime-verified.
- Multiple roles are structurally represented; cross-portal combination and selection are unresolved. The old contract priority order is superseded by the new user decision for this audit.
- Case row assignment is modeled, but Case API enforcement is absent from inspected source. Other resource scopes, sign-out/revocation guarantees and MFA/recent-auth remain open.
- Existing Phase 00 audit stays `PARTIAL`; independent verdict `PENDING`; phase gate `CLOSED`; no Phase 01/02 work started.

## Phase 00 R2 reconciliation

- Backend `develop` and fetched `origin/develop` are identical at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`; remote matches the expected repository, worktree was clean, and no pull was needed.
- Full source and reachable-history searches did not find AUTH-002 endpoint/DTO/service or `CaseService`. Treat the supplied clarification as not yet tied to a published commit/branch; no implementation is fabricated.
- Source route count remains 8 implemented business endpoints (AN-020…025, RT-001/002), 2 partial health endpoints, and conditional `/metrics`; 0 runtime-verified. Static OpenAPI publication is incomplete relative to the contract; Swagger runtime was not queried.
- `router.const.ts` includes all current route groups, and the earlier full Frontend build already passed against unchanged app source. The R0 route-constant defect is not reproduced. `npm run lint` exits 1 with 11 errors in existing Admin files; no application source changed in this audit.
- Postman CLI availability was verified in the environment, but no collection/environment assets were found under Backend `docs`/`tests`; no request was sent.
- `UI_ACTION_INVENTORY.csv` has 235 source occurrences. R2 records explicit unresolved occurrence classes, evidence gaps, and owners; this is not a claim that every business interaction was semantically reviewed.
- R2 remains PARTIAL: per-action product semantics, exact resource scope, published clarification source, Backend runtime, and phase-by-phase exact endpoint/test assignment remain unresolved. Independent review is requested; no phase advance.

## Phase 00 R3 closure reconciliation

- Audit completeness and implementation readiness are independent. The 181-row API inventory now has `AuditStatus`, `ContractStatus`, `BackendImplementationStatus`, `FrontendIntegrationStatus`, and `RuntimeVerificationStatus`; the integration matrix carries the same independent dimensions. Values do not imply runtime success.
- Semantic UI review: all 235 original source occurrences were reviewed and retained; control/event pairs link to 166 `SemanticActionId`s. Occurrence classifications: CLIENT_ONLY 99, NAVIGATION 12, API_QUERY 0, API_MUTATION 0, PLACEHOLDER 48, UNSUPPORTED 76, UNRESOLVED 0. No live business API call is evidenced by these controls. Three local/mock behavior gaps retain explicit owner and evidence text.
- AUTH-002 is `BLOCKED_BY_BACKEND_BASELINE` at local and remote `dfd64eaa750fe77bac4101f3a66c41ded24481b0`; the source absence is not a claim about another branch or deployed runtime. Backend owner action is specified in the Phase 00 report.
- Phase 01 generic HTTP foundation can be designed and contract-tested without live AUTH-002. Feature endpoint integration still requires crosswalks. Phase 02 contract-driven planning is separable from blocked live session/RBAC verification. No implementation authorization or phase advancement is implied.
- Existing build PASS and lint FAIL (11 errors/7 Admin files), Backend runtime NOT_VERIFIED, Postman collection/environment unavailable, and no API calls are reused from R2; they were not repeated.
- Proposed P00-01…P00-09 dispositions and 18-phase dependency reconciliation are in the report; independent review remains required.

## Phase 01 execution update — R0 (2026-12-03)

- Added an Admin-only Axios client at `src/api/admin/`; the Public `src/api/axios.config.ts` and `VITE_API_URL` were not changed.
- The client requires `VITE_ADMIN_API_ORIGIN`, restricts requests to same-origin relative paths under the previously audited `/v1/internal` prefix, and attaches only the configured token provider's Bearer token. The provider defaults to no token, so requests fail closed until a later auth phase configures it.
- Request cancellation, per-request timeout, generic typed response/request surface, JSON serialization, 204/text response preservation, safe error categories, and zero automatic retries are implemented.
- Local adapter-backed tests are recorded in `phases/PHASE_01_REPORT.md`; no live Backend request was made.
- No endpoint-specific DTO, feature service, or live API integration was added. Exact Backend response/error/pagination/trace wire fields remain unverified because the contract file and Backend clone were unavailable. AUTH-002 remains unavailable for runtime; Phase 02 has not started.
- API inventory and integration-matrix endpoint rows remain unchanged because this phase adds shared transport, not endpoint integrations.

## Current reconciliation — P00 R4 / P01 R1

- Replacement Backend source: `C:/Users/taing/OneDrive/Desktop/jobfree-admin-develop`; extracted archive, no `.git`. Supplied identity `08983f558bbcf925feaa02e33719ea1cf93d7fc7` is not independently authenticated. Do not use the obsolete `dfd64eaa750fe77bac4101f3a66c41ded24481b0` as current baseline.
- Contract/source: 178 unique contract method/path pairs; 157 unique route IDs registered (GET 107, POST 46, PATCH 4); 21 IDs absent. Module totals and missing IDs are in `phases/PHASE_00_REPORT.md` R4. Two health routes and one config-conditional metrics route are separate.
- AUTH-002 and Case source are present; source test files were inspected but not executed. Backend runtime, FE integration and E2E remain 0/NOT_TESTED.
- Prior 235 UI occurrences / 166 semantic actions remain preserved where Frontend files are unchanged. The 18-phase plan remains in place.
- Phase 01 R1 transport and shared wire primitives are implemented for independent review. No endpoint feature integration or Phase 02 work occurred. Separate Admin owner approval was not supplied; no broader policy decision is claimed.

## P01 R2 final foundation hardening

- Independent Phase 00 R4 verdict: `ACCEPT_WITH_LIMITATIONS`; static reconciliation accepted, runtime/release gates remain open. See `phases/PHASE_00_REPORT.md`.
- P01-11: money schemas enforce contract-backed VND and canonical string int64 bounds; conversion is guarded and errors remain schema validation failures.
- P01-12: JSON adapter fixtures verify success envelope, cursor (present/null), page-number envelope, metadata and exact money strings remain wrapped and unchanged.
- P01-13: session lifecycle, account switching, stale request/cache cleanup, token expiry/revocation, redirect, cross-origin Authorization and old-session cancellation are carried to Phase 02/16; none is claimed verified.
- Foundation suite: 15 local adapter/schema tests. Phase 02 remains NOT_STARTED pending independent Phase 01 review and separate authorization.

## Phase 01 R2 independent review disposition

- Review decision supplied with Phase 02 R0: `ACCEPT_WITH_LIMITATIONS`; P01-11 and P01-12 accepted, P01-13 accepted as carry-forward. The Phase 01 report preserves the review evidence and the unverified runtime limitation.
- Phase 02 R0 is in preflight only. Admin/Security owner authorization, Backend clarification/approval for the authentication and multi-role boundaries, SDK dependency approval, and an authorized non-production runtime are not established. No Phase 02 application source was changed; do not treat this note as implementation or authorization to advance.

## Phase 03A checkpoint update

- Phase 02 was deferred by the user; the open authentication, session lifecycle, multi-role and resource-scope findings are carried forward unchanged.
- Phase 03A implements a small presentation foundation in `src/components/ui` and `src/components/admin`, adopted only by the existing guarded Admin System/Admin Data dashboard pages. There are no new routes, business API integrations, auth changes, or dependency changes.
- 19 local Node tests pass (15 Phase 01 Foundation tests and 4 formatter tests). `npm run build` passes both Vite builds. Full/targeted lint status and browser verification are reported in `phases/PHASE_03A_REPORT.md`.
- Phase 03B remains blocked on Phase 02; Phase 04 is not started. No phase self-approval is implied.

## Phase 03A Login UI extension — R0

- Existing `/login` route and `GuestGuard` are preserved; the current placeholder page is extended with JobFree-branded responsive UI.
- React Hook Form + Zod validate email/password. The shared `Input`, `Button`, and `AdminFormField` are reused. Password is never transformed.
- No submit callback is connected: valid submission reports Authentication unavailable and does not send credentials, create a session, persist data, navigate, or show success.
- Future async callback boundary supports pending state and safe mapped errors; no Supabase, mock auth, auth store, route guard, token provider, or Backend behavior was changed.
- Current installed versions were read from `node_modules`; no package change. Combined suite: 28/28 pass (9 Login schema + 19 existing). `npm run build` passes TypeScript and both Vite modes. Targeted ESLint passes; full lint retains 11 errors across 7 untouched legacy `src/admin/` files.
- Built-in browser smoke check at 1440, 768, and 375 px showed no horizontal overflow; empty-field errors and unavailable-auth behavior were verified. No real credentials entered. Component tests, Enter-key browser test, and screen-reader test remain NOT_RUN.
- Phase 02 remains deferred; Phase 03A is still awaiting independent review; Phase 03B and Phase 04 are not started.

## Phase 02 R2 implementation checkpoint

- Implemented the authorized Supabase-to-Backend AUTH-002 authentication boundary, principal validation, single-role fail-closed policy, session lifecycle, guarded portals, capability helpers, sign-out, and session-scoped request cancellation. No Backend, database, public, or business API implementation changed.
- Local configuration currently fails closed because the Supabase URL is not a project-root URL. The Render readiness request timed out; login, CORS, and deployed authorization remain unverified.
- Foundation and auth Node tests pass 30/30; build passes both public and Admin. Targeted ESLint passes. Full lint remains at 11 errors in 7 legacy `src/admin/` files.
- See `phases/PHASE_02_REPORT.md` and `learning/PHASE_02_LEARNING_GUIDE.md`. Phase 02 is `REVIEW_REQUIRED / PARTIAL`; stop before Phase 03B/Phase 04 pending independent review and working local runtime configuration.

## Phase 03A Login UI extension — R0 status reconciliation

The Login UI presentation extension remains as implemented and independently reviewed in `phases/PHASE_03A_LOGIN_UI_REPORT.md`. The earlier statement that its submit path was unconnected/no auth store was true at that checkpoint; Phase 02 R2/R3 subsequently connected and hardened the flow. Do not treat the earlier checkpoint text as current auth behavior or as approval of Phase 02.

## Phase 02 R3 review-fix checkpoint

- Corrected the tracked Supabase URL to its HTTPS project root while preserving the project host and other configured values. No Vite mode-specific overrides were present; no secret pattern was detected. Keep the tracked `.env` out of commits.
- Auth guards now require current, unexpired verified authorization. Capability helpers fail closed and define empty-list behavior. AUTH-002 bootstrap is the only pre-verification API request; business requests require verified application authorization.
- Auth mutations are serialized; generation/session-token checks and a persistent logout fence protect against stale login/restore/refresh outcomes. API refresh is limited to 401 and actual Backend `CAPABILITY_REQUIRED`; other 403 and 503 do not replay requests.
- R3 local regression suite includes the prior Foundation/auth tests and deterministic lifecycle races. See `phases/PHASE_02_REPORT.md` for exact latest counts/build/lint evidence.
- Render `/health/live` and `/health/ready` GET requests timed out. OPTIONS CORS preflight for `http://localhost:5173` returned 204 with expected values. No manual account login was run while Render GET health was unavailable; user-reported accounts remain pending live verification.
- `npm audit --json` found 22 vulnerabilities (10 moderate, 11 high, 1 critical); affected versions checked in the baseline lockfile were already present. Critical cross-spawn is under dev-only ESLint; production Axios, React Router, and Zod advisories also require dependency-owner review. No upgrade was applied.
- Policy: `SINGLE_ROLE_POLICY=CONFIRMED`; `PORTAL_SELECTION=NOT_SUPPORTED`; `PORTAL_SWITCHING=NOT_SUPPORTED`; `BACKEND_SINGLE_ROLE_ENFORCEMENT=UNRESOLVED`; `FE_INVALID_ROLE_ARRAY_HANDLING=FAIL_CLOSED`.
- State: `REVIEW_REQUIRED / PARTIAL`; stop before Phase 03B/04.

## Phase 02 R4A — login error visibility fix

- Fixed the guest-route lifecycle so a user-initiated login keeps its form mounted while AUTH-002 verification runs. Safe mapped errors remain visible, previous errors clear on retry, and protected routes remain blocked until authorization succeeds.
- Added regression coverage for login error mapping, `verifying-login`, guest outlet retention, AUTH-002 failure cleanup and account-switch timing. Node suites: 78/78 pass; build and changed-file lint pass. Full lint still has the established 11 errors in 7 untouched legacy Admin files.
- Runtime/browser checks were not run in R4A as instructed. The 500 trace and endpoint are user-reported; the endpoint has not been identified. Dependency audit findings are documented without upgrades.
- State: `REVIEW_REQUIRED / PARTIAL`. Await independent review. Do not proceed to Phase 03B/04.

## Phase 03A R1 — shared Admin UI foundation

- Continued the existing Phase 03A R0 components after auditing their current implementations. Added caller-configured `AdminShell`, header, responsive/collapsible sidebar, grouped navigation, breadcrumbs, account menu, table column visibility/row action affordance, date-only range validation, shared native controls, skeleton/async display compositions, KPI/chart framing and detail/key-value components.
- The shell is not wired into production routes. Separate Admin owner approval is not evidenced; `InternalLayout`, authentication and route guards remain unchanged. No business API, backend, public, role policy, or dependency changes were made by R1.
- Added a component catalog, implementation examples, exercises and review questions. Native browser controls are used where they provide keyboard/accessibility behavior without a new package. Date ranges are explicitly start-inclusive/end-exclusive; no endpoint semantics are assumed.
- Browser visual/keyboard/dialog checks: `NOT_RUN`; no isolated preview harness exists, and no auth bypass was introduced. Build, tests, targeted/full lint and diff checks are recorded in the R1 report.
- Phase 02 remains `PARTIAL / RUNTIME_DEFERRED`; Phase 03B remains `BLOCKED`; Phase 04A remains `NOT_STARTED`. Await independent review of R1.

## Phase 03A R2 — final UI quality and isolated preview

- Corrected column visibility against valid IDs and mandatory columns; added pure tests. Replaced overflow-prone row action popup with a named inline action group.
- Chart background refresh now retains prior content and reports refresh non-blockingly. Service unavailability maps to the explicit unavailable state and preserves caller retry.
- Tabs now handle invalid/disabled values and empty/all-disabled collections without inventing a selection; keyboard navigation skips disabled entries. Added utility tests and documented the controlled caller contract.
- Tooltip is only a browser-native title hint; full tooltip behavior is deferred. Admin sidebar reuses the existing JobFree logo asset in expanded/collapsed modes.
- Added an isolated Vite dev-only preview at `/__admin-ui-preview`; it is served only in `admin-preview` mode and is not a production route. It uses synthetic UI fixtures, no auth/API calls. Production build passed and `dist` inspection found no preview entry or fixture strings.
- Built-in browser initialization/local HTTP observation were unavailable in this run; no visual/accessibility viewport verification is claimed. Read the Phase 03A report for exact final build/lint/test evidence. No Phase 04A work began; await independent review.

## Phase 03A R3 — Admin System/Data production UI (partial)

- Integrated the shared AdminShell through `AdminConsoleLayout` into the existing protected Admin System and Admin Data route groups. Customer Support continues using its original `InternalLayout`.
- Replaced both dashboard unsupported placeholders with styled production pages that clearly disclose missing business-data integrations. No fixture metrics or preview interactions are shown.
- Removed the R2/R3 dev preview HTML, page, styles and Vite middleware at the user's direction.
- Required Radix, TanStack Table, Recharts, DayPicker/date-fns and cmdk package installation remains blocked because npm registry requests stalled. R3 build/lint sessions did not return output and were interrupted. Browser, responsive, keyboard and accessibility verification remain NOT_RUN.
- State: `PARTIAL / REVIEW_REQUIRED`; Phase 04A remains unstarted. See `phases/PHASE_03A_REPORT.md`.

## Phase 03A R4 — visual gate enforcement

- Replaced the neutral Admin console palette with isolated JobFree semantic tokens and applied them to the real protected Admin System/Data shell, active navigation, shared controls and dashboards. The login-only theme and Customer Support layout remain outside the new theme scope.
- Root cause of the previous muted appearance: the loaded Admin theme itself defined gray/blue neutrals and active navigation consumed neutral tokens; Radix portals were outside the CSS-variable scope.
- Radix portal content now receives the Admin token scope. The two overview pages show unavailable states without fake KPIs, inactive actions or developer-facing wording.
- 86/86 Node tests pass. Visual browser verification remains NOT_RUN because the local Vite server could not be reached by the built-in browser. `npm audit` could not query the npm registry because DNS failed. User visual acceptance remains pending; see `phases/PHASE_03A_REPORT.md` for exact commands/results and manual review steps.
- Phase 04A: NOT_STARTED. Stop for independent review and user visual acceptance.

## Phase 02 R4B — Authentication runtime recovery

- User reports Backend Authentication has been fixed. Config values were checked without printing secrets: HTTPS API origin and Supabase project-root URL valid; browser-safe publishable key present; no mode-specific env override files. `npm run dev` did not emit ports/URLs in this environment.
- Bounded health GETs and CORS OPTIONS returned no HTTP status (`HttpRequestException`), so live Backend/CORS/AUTH-002 remain unverified. No credentials were available to this execution and no login was attempted.
- Source inspection plus existing deterministic tests found no confirmed frontend auth defect. The FE continues to fail closed for empty/unknown/multiple roles; Backend exact-one-role enforcement remains unresolved in prior source evidence.
- Full tests: 86/86 PASS. Build/lint/audit final statuses are in the R4B report. No auth changes were necessary. Identity Review endpoints do not match existing VER-001–VER-005 contracts; details remain blocked and no CCCD request occurred.
- Priority recorded: Phase 02 R4B → Phase 03B (subject to open prerequisite/review gates) → proposed Phase 07A Identity Verification → remaining Master Plan phases. No automatic phase advance; Phase 03A visual acceptance remains pending.

## Phase 07A.1 R0 — IDR-001 masked queue integration

- Implemented only `GET /v1/internal/identity-reviews` through the existing Admin API client. Both existing guarded routes now load the shared queue page; Admin Data still has no Identity Review route.
- The extracted Backend snapshot and separate OpenAPI contract were inspected read-only. Contract SHA-256: `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`. Contract and inspected source support the queue; deployed runtime remains unverified.
- Query and successful response shapes are validated with Zod, masked values are preserved, and pagination uses opaque cursor history without totals. Obsolete requests and prior session results are not displayed after authorization context changes; queue state is not persisted or logged.
- No reveal/decision call, Auth rewrite, dependency change, Public/Backend change, or Admin Data route was added. IDR-002 and IDR-003 remain NOT_STARTED.
- Live queue access and authenticated browser interaction were not authorized; runtime/browser status is NOT_RUN. Manual verification steps and limitations are in `phases/PHASE_07A_1_REPORT.md`.
- Independent review is required before Phase 07A.2. No automatic phase advance.

## Phase 03B R0 — Portal and capability integration

- Prepared Identity Review routes under the existing Admin System and Staff (`/cskh`) portals. Shared navigation is filtered by the current verified AUTH-002 capability; direct route guards fail closed and return unauthorized sessions to their own dashboard/login.
- Reused one shared unavailable-state feature module. No IDR API request, identity data, reveal, or decision operation was performed. Admin Data has no IDR navigation or route.
- Backend source evidence: current extracted snapshot has no `.git`; the supplied archive comment cannot be independently matched. Read-only inspection found 161 named route IDs, including three IDR routes using `verification.review`. Backend role validator accepts 1–3 roles, conflicting with Frontend existing single-role fail-closed policy.
- Added the three IDR records to both API registries. Whole inventory reconciliation remains open: 184 unique Frontend inventory IDs versus 161 Backend named IDs; after adding IDR, 36 inventory-only and 13 Backend-only IDs remain.
- User manually verified Authentication; runtime is recorded as `USER_VERIFIED`, not independently verified. No auth implementation changes.
- Focused capability/guard/navigation tests pass 8/8 and full production build passes. Full regression, lint, dependency inventory, audit and diff checks are recorded in the Phase 03B report.
- Phase 07A: `NOT_STARTED`; no automatic phase advance.

### Phase 07A.1 R1 — regression and privacy hardening

The same-account Auth test failure was reproduced; the defect was in test synchronization, not confirmed production Auth logic. The test now waits for observable context and store transitions, and verifies old-request cancellation and fail-closed access during revalidation. Five independent exact runs passed. IDR-001 now validates documented CCCD/DOB masks, keeps filters visible through loading/errors, scopes retries and selected details to the current request, and offers explicit first-page recovery for generic cursor validation failures. Regression was 107/107 serialized and normal; Auth 32/32; focused IDR 14/14; build and targeted lint passed. Full lint retains 11 legacy errors in seven unchanged `src/admin/**` files. npm audit was blocked by registry DNS. No live queue/browser verification was authorized. See `phases/PHASE_07A_1_REPORT.md`; independent review is pending and no phase advanced.
## Phase 07A.2 — IDR-002 secure temporary reveal

IDR-002 is implemented in the shared Identity Review feature for Admin System and Staff under the existing `verification.review` guard. The purpose is trimmed and validated (5–300 characters), the response envelope and matching submission ID are validated, and the user must explicitly submit before one POST. Revealed fields are separate from masked queue data, kept in dialog-local state, explicitly hideable, and automatically hidden after a 60-second UI deadline. Closing or changing authorization/query/submission scope invalidates the attempt. No automatic retry, persistence, export, clipboard, logging, analytics, or decision request was added.

Regression: 115/115 passed in serialized and default full suites; Auth 32/32; focused IDR 22/22; dependency tree PASS. Build passed for Landing and Admin. Targeted lint passed after the final handler correction; full lint retains 11 existing legacy errors in `src/admin/**`. `npm audit --json` was blocked by DNS for `registry.npmjs.org`. No live reveal or browser verification was run. The 60-second deadline is UI policy, not secure memory erasure. Backend source maps `IDENTITY_REVIEW_NOT_PENDING` to 409 while the OpenAPI omits 409; the UI uses a generic safe conflict message. Existing single-role and Phase 07A.1 runtime limitations remain. See `phases/PHASE_07A_2_REPORT.md`; IDR-003 remains NOT_STARTED.


## Phase 07A.2 R1 — lifecycle hardening

Closed P07A2-01..06 within the existing feature: single generation-gated deadline timer; per-dialog attempt lifecycle; request revisions that distinguish A→B→A and disable stale row/cursor actions; pending-only reveal and safe 409 refresh; exact W3C trace format; deterministic lifecycle tests. No dependencies, Auth, Backend, Public, portal shell or IDR-003 changes.

Backend state boundary: RevealAsync delegates to the downstream reveal command; shared mapping converts IDENTITY_REVIEW_NOT_PENDING when returned. Available downstream requirements list that error for decision, not explicitly for reveal; IDR-002 OpenAPI omits 409. Frontend blocks known completed rows but does not replace Backend enforcement. Runtime/browser verification remains NOT_RUN.

Revision R1 validation completed: focused Identity Review regression 26/26 and full Node regression 119/119 in serialized and default modes; build and targeted ESLint pass. Full lint retains 11 legacy errors in seven unchanged `src/admin/**` files. `git diff --check` passes; TEST_MATRIX parses with 465 rows, six R1 scenarios, and no duplicate TestId. npm audit remains blocked by registry DNS. Browser/runtime checks and live reveal calls were not run. IDR-003 remains NOT_STARTED; independent review is pending.

## Phase 07A.3 R0 — IDR-003 decision integration

Implemented the shared approve/reject flow in the existing Identity Review dialog for Admin System and Staff. Current pending rows only are actionable. Request and success response are validated against IDR-003; an explicit masked confirmation is required. Idempotency keys are generated with browser `crypto.randomUUID()` at confirmation, bound in memory to actor/auth subject/session/submission/decision/normalized reason, and reused only for explicit same-intent retries after uncertain results. No automatic replay, changed-payload key reuse, identity field, persistent state, or optimistic list mutation was added.

Verified OpenAPI SHA-256 remains `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`. Backend route, validator, service and endpoint tests were inspected. Audit is written before downstream command dispatch, with audit failure failing closed. Same idempotency key is forwarded, while RabbitMQ correlation command ID is newly generated per HTTP attempt. Downstream durable de-duplication and exactly-once behavior are not independently verified. No live command was sent.

Focused Identity Review suite passed 40/40, and the full sequential Node regression passed 133/133. `npm run build` completed with exit 0 for Landing and Admin; targeted ESLint for changed Identity Review implementation files passed. Full `npm run lint` exited 1 without captured diagnostics; the known baseline is 11 lint errors in seven unchanged `src/admin/**` files, so no new full-lint finding is attributed without current diagnostics. `TEST_MATRIX.csv` parses with 479 data rows, all 14 P07A3 IDs, no duplicate TestId, and no missing required fields. `git diff --check` passed. `npm audit` remains blocked by registry DNS (`ENOTFOUND registry.npmjs.org`). Browser and deployed API verification are NOT_RUN; IDR-003 runtime remains NOT_RUN. Phase 07A.4 remains NOT_STARTED; independent review is requested.

## Current runtime completion checkpoint — Identity Review

The production route modules lazy-load portal entry pages under `src/pages/admin-system/identity-review/` and `src/pages/customer-support/identity-review/`; both render the shared `src/pages/shared/identity-review/IdentityReview.page.tsx` at `/admin-system/identity-reviews` and `/cskh/identity-reviews`. The Admin System and Staff menu entries both require `verification.review`; `AdminConsoleLayout` filters menu entries against the current AUTH-002 principal, and `RoleGuard` blocks direct route access when that capability is absent. Therefore the screenshot showing only the dashboard item is consistent with a current session that does not expose this capability; the screenshot alone does not prove why AUTH-002 omitted it.

The shared page and dialog connect IDR-001 list/filter/pagination/refresh, IDR-002 reasoned temporary reveal, and IDR-003 approve/reject with confirmation and idempotency. Backend source seed defaults grant `verification.review` to `admin_system` and `staff`, but neither seed source nor local code proves the deployed database grant or the signed-in principal's current AUTH-002 payload. No authorization bypass was made. Do not reveal real identity data or submit real decisions for diagnosis.

Status: `UI_IMPLEMENTED`; `API_CONNECTED` (source-level); `BUILD_PASSED` (current run); `LINT_PASSED` not claimed because lint did not complete; `USER_VERIFICATION_PENDING`; deployed API/AUTH-002 capability payload and browser rendering `NOT_RUN`. User should open one route matching their portal, refresh/sign in again if needed, and confirm the Verify menu appears. If absent, the safe next evidence is whether the latest AUTH-002 capabilities array contains `verification.review` (do not share tokens, passwords, full PII, or unrelated payload fields).
## Phase 06 — User Management

- Added the guarded Admin System route `/admin-system/users` and AUTH-002-filtered sidebar entry. The page uses the existing shared Admin API client and Admin design system; no authentication or capability bypass was introduced.
- Source-level UI/API wiring covers USR-001 list and USR-002 detail with backend pagination, search and filters, masked contact fields, loading/error/retry/empty states, and detail refresh. No PII reveal endpoints are called.
- USR-003 status change is connected with explicit confirmation, required reason/open related case, expected version and idempotency key. The Backend source uses `support.case.manage`, while the API contract proposes `user.status.manage`; this mismatch remains unresolved. Backend transition dependency REQ-CB-044 is `isDone=false`, so mutation runtime is unverified and must be treated as unavailable until resolved.
- Backend list/detail routes are registered, but their Client dependencies REQ-CB-017 and REQ-CB-033 are `isDone=false`; production runtime may return a dependency error. USR-004..USR-007 have no matching registered Backend routes in the inspected snapshot and remain blocked; no PII grant/reveal UI was added.
- No live API request, user status mutation, runtime/browser verification or automated tests were run. `USER_VERIFIED` is pending. Build/lint/diff results will be appended after validation.

Validation for Phase 06: `npm run build` PASS (TypeScript, Landing Vite build, and Admin Vite build; Vite reported the existing >500 kB chunk advisory). `npx eslint src/pages/admin-system/user-management/UserManagement.page.tsx src/pages/admin-system/user-management/components/UserDetailDialog.tsx src/services/admin/user.service.ts src/routes/admin-system/AdminSystem.route.tsx src/routes/router.const.ts src/layouts/internal/AdminSystem.menu.ts` PASS. Full `npm run lint` FAILS on the known 11 errors in seven legacy `src/admin/**` files; one initial warning in the new dialog was removed, and targeted lint passes. `git diff --check` PASS. Automated tests were intentionally not run or added under the supplied workflow. Runtime API, browser, and user verification remain NOT_RUN/PENDING.

## Admin module architecture refactor

- User Management now belongs to `src/pages/admin-system/user-management/`; its page, dialogs, module model/schema, module service, and use cases are separated by responsibility. USR-001..003 calls live in `src/services/admin/user.service.ts` and use shared API contract schemas under `src/api/admin/contracts/`.
- Identity Review keeps portal entry pages at `src/pages/admin-system/identity-review/` and `src/pages/customer-support/identity-review/`, while one implementation and its privacy lifecycle/use cases live at `src/pages/shared/identity-review/`. IDR-001..003 calls live in `src/services/admin/identity-review.service.ts`.
- All six Backend API IDs continue through the existing shared Admin API client. Route URLs, role/capability guards, API payloads, response validation, cancellation, masking, reveal expiry, decision confirmation, idempotency, and errors were preserved. Public, Landing, Admin Data, Auth, Backend, dependencies, and legacy `src/admin/` were not refactored.
- Architecture rules are documented in `docs/architecture/FRONTEND_MODULE_ARCHITECTURE.md` and `AGENTS.md`. Existing Identity Review tests were moved with the module and their imports/static path references were updated; no test was added and no regression suite was run as directed.
- Validation for this refactor: `npm run build` PASS (TypeScript, Landing and Admin bundles; existing large-chunk advisory); targeted ESLint on changed module/API/route paths PASS; full `npm run lint` FAIL with the existing 11 errors across seven unchanged legacy `src/admin/**` files; `git diff --check` PASS. No automated tests were run or added as directed. Live API, browser, and user verification remain NOT_RUN/PENDING.

## Phase 05 — Job Operations (source implementation)

- Added the guarded Admin System route `/admin-system/jobs` and the AUTH-002 capability-filtered “Ca làm” sidebar entry (`operations.dashboard.read`). The page is in the current role-routed application; legacy `src/admin/` was not changed.
- OPS-002..OPS-013 are wired in `src/services/admin/job.service.ts` and used by the Job Management page: server-side list/search/filter/page, Backend state tabs, service/region choices, detail, event history, candidates, assignments, reasoned state transitions, Admin offer and withdrawal. OPS-001 remains deferred: Backend TASK-0094 states generic resolution-code lookups lack an approved source; no endpoint was called for it.
- Mutation requests carry `expectedVersion`, matching `If-Match`, and a per-intent `Idempotency-Key`; no automatic retry is configured. Ambiguous mutation results retain the same key and require an explicit successful GET reconciliation before another submit. OFFERED is displayed as a Worker response pending state.
- Job state, payment state and funds state remain separately labeled. Money is formatted from integer-string DTOs by the shared BigInt-safe Admin formatter; this UI does not calculate payout or release eligibility.
- Backend source registers OPS-002..013, but Client Backend requirements REQ-CB-016, 027–032 and 041–043 remain open; runtime may report dependency unavailable. OPS-011 may return null counts. No live reads or mutations were sent, so deployed origin/CORS/token behavior and user verification remain untested.
- Backend capability differences remain visible: OPS-006 route uses `operations.dashboard.read` while contract says `job.assignment.manage`; OPS-007/010 Backend routes use `support.case.manage` while contract says `job.assignment.manage`. UI uses the AUTH-002 effective capability plus Backend `allowedActions`, and does not grant permissions.
- No deployed API request was made. `npm run dev` starts the role-routed Admin on Vite port 5173 (the landing app uses 5174); the expected local page URL is `http://localhost:5173/admin-system/jobs`. This URL is derived from repository configuration and has not been opened in a browser in this checkpoint.
- Validation and runtime results are recorded in the Phase 05 execution handoff; no automated tests were added or run.

### Phase 05 R1 — reviewed lifecycle and UI corrections

Refactored the production Jobs page into module-owned filters, state tabs, table, detail, timeline, assignment list, and mutation dialogs. The route, AUTH-002 capabilities, OPS endpoints, shared Admin shell, and existing API client remain in place. Search is debounced; OPS-011 counts are keyed only by its supported search/service/region filters, stale counts are hidden while search is pending, and risk-only/page/page-size changes do not request new tab counts. OPS-011 does not receive the unsupported `riskOnly` parameter.

Transition, offer, and withdrawal intents are separate and freeze actor/session, resource, action, normalized reason, expected version, applicable Worker/availability/matching versions, idempotency key, and request payload. Preconditions are checked before setting the synchronous mutation lock; locks release in `finally`. A successful GET is shown only as reconciliation evidence and never as proof that a prior mutation did not apply. Exact same-intent replay requires current authorization and currently allowed action; a fresh key is not used to resolve an uncertain command. An explicit Backend idempotency-key conflict blocks both replay and creation of a replacement command. A pending intent stays available while the detail dialog is closed and is surfaced at the page level.

Read requests are canceled or ignored after dialog close, query change, capability/session change, or unmount. UI labels use “Người lao động”, “Nhà tuyển dụng”, and “Xem chi tiết ca”. This is source-level implementation only: live API, CORS/token, and browser verification were not performed. OPS-001 lookup source, REQ-CB-016/027–032/041–043, and OPS-006/007/010 capability mismatches remain Backend/contract blockers. Automated tests were not added or run as directed; see the R1 execution handoff for build, lint, and diff results.

### Phase 07B R0 — Incident & Support

Production role-routed Case Management is integrated at `/admin-system/cases` and `/cskh/cases`, sharing the implementation in `src/pages/shared/case-management/`. CASE-001/003/004/002/007 are connected to list, detail, cursor history, manual create and allowed state-transition UI. Both routes require existing authentication, their portal role, and AUTH-002 capability `support.case.manage`; Backend remains authoritative for Staff assigned-only resource scope.

CASE-005/006 service contracts are represented, but no UI mutation is enabled: safe assignee lookup is unavailable, and findings require clean submitted evidence IDs with no upload/selection workflow in scope. RESOLVE is unavailable without a supported resolution-code source and sufficient evidence. Source supports three case types beyond the current endpoint contract’s documented list. No live request, case mutation or browser validation was run. See `phases/PHASE_07B_REPORT.md`.

### Phase 07B R1 — Case Management Completion

Refactored the shared case page into module components, model, module service and use cases; added official CASE API comments; hardened actor/session-bound idempotency, synchronous mutation locks, receipt validation and stale-request handling. Routes remain `/admin-system/cases` and `/cskh/cases`. CASE-005/006 and RESOLVE remain unavailable for the documented Backend source/lookup blockers. See `phases/PHASE_07B_R1_REPORT.md` for finding dispositions and final verification.

### Phase 09 — Finance and Transactions

Added the guarded production Admin System finance routes for payments, transactions, requests/proposals, executions, receivables, and reconciliation items. Source-level API/UI integration covers 22 IDs: FIN-001..004, FIN-007..018, FIN-021, FIN-023..029. FIN-022 has a command service but no safe UI because evidence lookup/selection is unavailable; FIN-034 has a read service but no UI-accessible run identifier; FIN-032, FIN-033, FIN-035, and FIN-040 are blocked because their routes are absent in the inspected Backend archive snapshot. Finance command intents use in-memory actor/session scope, idempotency keys, synchronous locks, expected versions, explicit confirmation, and no automatic retry. Provider acceptance is not presented as settlement. See `phases/PHASE_09_REPORT.md` for the endpoint-level disposition and limits.

**P09 UI consolidation:** Finance navigation now uses `/admin-system/finance?tab=...` with one capability-filtered sidebar item. The six previous finance URLs remain guarded redirects to their matching tab. Only the active module mounts; read requests cancel on tab changes, while module-level financial intents survive unmounts for the current authorization session. API coverage and Backend blockers are unchanged; see the UI consolidation revision in `phases/PHASE_09_REPORT.md`.

Backend evidence came from the extracted `jobfree-admin-develop` source folder and `docs/API-CONTRACT_v2.md`. The folder lacks `.git` metadata, so its supplied archive commit metadata is not independently verifiable. No deployed API/browser verification or real financial operation was performed. Phase 10 remains not started. Validation: build PASS; targeted lint PASS; full lint has 11 errors in unchanged legacy `src/admin/**`; automated tests NOT RUN as instructed; `git diff --check` PASS.

### Phase 09 R1 — Financial safety and correctness

Applied targeted fixes for resource-scoped cross-action intent locks, isolated list/detail state, stale detail invalidation on version conflicts, strict proposal receipts, execution response-state validation, use-case authorization boundaries, and allowlisted finance detail rendering/confirmation. FIN-028 remains fail-closed for historical executions pending evidence of provider-side/cross-session deduplication. Backend source shows FIN-024/025 return APPLIED receipts (HTTP 200), while FIN-028/029 return accepted asynchronous execution results (HTTP 202). No route/API mapping changed; the existing integration matrix remains current. See `phases/PHASE_09_R1_REPORT.md` for finding-level evidence and limitations.

### Phase 09 R2 — Financial safety hotfix

FIN-024/025 receipt validation now explicitly requires `APPLIED`. FIN-029 is treated as asynchronous HTTP 202; accepted inquiries remain fail-closed, with explicit in-progress messaging and a manual detail reload action rather than automatic retry or a replacement key. Authorization generation, resource identity, expected/result version, read-start intent revision, and in-flight intents now constrain mutation completion and GET reconciliation. FIN-F07 and the existing Finance API/Backend blockers remain unchanged. See `phases/PHASE_09_R2_REPORT.md`; runtime and real financial operations were not performed.

### Phase 10 — Payables, payout batches, and financial periods

Connected the eight registered Backend read routes FIN-005/006, FIN-013/014, FIN-019/020, FIN-036, and FIN-038 to the existing guarded Finance page. Navigation is grouped into Giao dịch, Xử lý chi trả, and Kiểm soát tài chính; only the active module mounts. Period routes accept the Backend-verified `payment.reconcile` OR `settlement.deterministic.execute` capability. Five contract commands (FIN-030/031/041/037/039) remain blocked because the inspected snapshot has no registered routes; no mutation UI/service was added. See `docs/admin-integration/phases/PHASE_10_REPORT.md` and Phase 10 rows in both API registries. Extracted Backend provenance and deployed runtime remain unverified; automated tests were not run as instructed.

Phase 10 R1 review corrections: resource response IDs are checked against request IDs; period results are labeled by input revision, run state and Backend freshness; payable eligibility filtering now matches the verified `eligibleOnly=true` semantics; payout batch detail can load one Backend-referenced payable at a time; read-only availability copy and period terminology were clarified. See `docs/admin-integration/phases/PHASE_10_R1_REPORT.md`. The eight reads and five blocked commands are unchanged.

## Phase 14 R0 — Audit and Realtime — 2026-12-05

- RT-001 and RT-002 are connected to the guarded Admin System route `/admin-system/live-monitor`. The page uses the shared Admin API origin, Bearer token provider, AUTH-002 authorization state, and session abort signal; it validates snapshot and SSE payloads and preserves Backend totals rather than deriving them from regional rows.
- RT-002 source emits an initial snapshot, region deltas and heartbeats, then closes at token expiry. Reconnect begins with a new snapshot; inspected Backend source does not implement the contract's `Last-Event-ID` replay. This is snapshot resynchronization, not lossless event delivery.
- AUD-001/AUD-002 source routes exist and require `principal_capability.manage`, but integration is blocked: the active Admin System PRD requires scoped audit viewing, while the inspected list query does not apply viewer row scope and detail lookup uses ID only. No audit UI/request is exposed until scope is reconciled.
- Backend source is an extracted archive directory without `.git`; supplied archive metadata is recorded in the report but cannot be verified as a Git HEAD. All deployed/runtime statuses remain `NOT_TESTED`.
- Phases 11–13 remain deferred, not completed. No Phase 15/16 work began. See `phases/PHASE_14_REPORT.md`.
