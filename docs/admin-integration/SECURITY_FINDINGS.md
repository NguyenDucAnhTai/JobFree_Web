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

## Phase 02 R4A login visibility

- **R4A-LOGIN-01 — Resolved locally, review required.** A guest-route loading replacement unmounted the login form during user-initiated AUTH-002 verification, hiding the submission error and discarding form state. `GuestGuard` now keeps the guest outlet mounted only during `authenticating` / `verifying-login`; initial session restoration remains a loading state. `AuthGuard` and `RoleGuard` still withhold protected content until verified authorization. Unit/regression tests pass; browser confirmation was explicitly not run.
- **R4A-LOGIN-02 — Safe error boundary improved, review required.** Invalid credentials are classified by Supabase's `invalid_credentials` code. Backend/system errors use safe Vietnamese messages and an allowlisted trace ID; raw exception/response text is not rendered. Authorization 401/403/503/network/500 remain distinct safe outcomes. User-reported 500 trace `b818f0724c402b815b769c63f86d05bc` is not independently verified and its failing endpoint is unknown, so it is not evidence that AUTH-002 itself returned 500.
- No permissions, role policy, API contracts, Backend behavior, or financial behavior were broadened. Manual login/session/route runtime acceptance remains outstanding. No live credentials were used.

## Phase 03A R1 presentation boundary

- `AdminShell` is presentation-only and accepts caller-provided menu items/account/logout actions. It has no dependency on `useAuthStore`, API services, capabilities or roles. Displayed links do not grant authorization; current route guards and Backend checks remain required.
- No production route was mounted to the new shell; Auth Store, Supabase client, AUTH-002 lifecycle, token provider, guards, capabilities, session cancellation and logout semantics were not changed by this checkpoint. No protected API request was added.
- The mobile navigation uses a native modal `<dialog>` with cancel/close handling. Browser focus/keyboard behavior is not visually/runtime-verified because no isolated preview harness was available and production authentication was not bypassed. Treat accessible focus restoration as `NOT_RUN`, not as security/accessibility certification.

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

## Phase 03A security boundary update

No authentication behavior, route registry, guard, API token provider, role/capability mapping, or business action was modified. New UI compositions do not decide authorization; navigation renders only caller-supplied links and is not a security control. The current role-routed Admin dashboards remain inside their existing guards. No new production route, API request, test identity, or mock authorization fixture was added. The legacy `src/admin` demo-auth code remains unchanged; its entry point/deployment exposure must be reviewed before any migration. Phase 02 session/auth/resource-scope findings remain open.

## Phase 02 R2 auth boundary update


## Phase 02 R3 review dispositions and dependency audit

- R2 config, guards, capability helpers, auth races, token-provider separation, and error handling were revised in source. See `phases/PHASE_02_REPORT.md` for each finding and test evidence.
- Single-role policy is confirmed; portal selection/switching are not supported. Backend source still allows a role array, so Backend single-role enforcement remains an open source discrepancy; no Backend/database change was made.
- Supabase URL was corrected to a project root. The `.env` is tracked; no service-role/secret/private-key/password/access-token patterns were detected, but the file must not be committed or its values shared.
- Render health GET calls timed out; OPTIONS CORS preflight returned 204 with expected headers. Actual browser request, live login, AUTH-002, and session restoration remain unverified.
- npm audit: 22 findings (10 moderate, 11 high, 1 critical). The vulnerable package versions inspected in HEAD and current lockfiles are the same, so findings predate Phase 02 R3 and are not attributed to the Supabase SDK install. Critical `cross-spawn@7.0.6` is development-only through `eslint@10.5.0`; its Windows batch-file command-injection advisory affects toolchain use when an attacker-controlled batch path is passed. Production/shared dependencies with high advisories include `axios@1.18.1` (through `follow-redirects@1.16.0`), `react-router-dom@7.18.0`/`react-router@7.18.0`, and `zod@4.4.3`. Vite and ESLint findings are development-only. Review advisory applicability to actual browser usage; schedule patched compatible updates before release/toolchain use. No force audit fix or unrelated dependency upgrade was performed.

## Phase 03A R2 isolated preview boundary

The optional shared Admin UI preview is served only by the Vite development server when started with `--mode admin-preview`, at the dedicated `__admin-ui-preview` middleware path. It is not added to the production React Router tree or Vite production inputs. Preview fixtures are explicitly synthetic presentation values and do not import the Auth Store, Supabase client, API client, or permission evaluators; no JWT, fake authenticated principal, protected business request, or production fallback is used. Production artifact exclusion is checked after the final build. The preview is not a security control and must not be deployed as an Admin portal. Browser visual verification was unavailable in this execution environment.

R2 verification update: `npm run build` succeeded for both production Vite modes. The generated `dist` contains no preview-named artifact and no preview entry/fixture strings. Browser rendering remains NOT_RUN.

R3 scope/security note: Admin System/Data now use `AdminConsoleLayout` beneath their existing auth and role guards. The shell displays identity from the auth store and delegates logout to the existing store action; it does not grant permissions or call business APIs. Customer Support's shared `InternalLayout` was not changed. No authentication, route-guard policy, backend authorization, or public code was changed by this revision. Registry installation failure leaves the planned accessible component libraries unavailable; no browser accessibility guarantee is inferred without verification.

## Phase 02 R4B runtime boundary

R4B made only read-only bounded probes using the configured API origin and no credentials. The health GETs and session-context CORS OPTIONS did not produce an HTTP status in this environment; do not infer Backend readiness or CORS success. No account was accessed and no token, password, email or CCCD data was collected. Existing fail-closed single-role handling remains in source; Backend multiple-role enforcement is unresolved. Identity Review reveal/decision endpoints were not called. See `phases/PHASE_02_REPORT.md` for evidence and safe manual verification steps.

Current `npm audit --json` is unavailable due npm registry DNS (`ENOTFOUND registry.npmjs.org`); prior audit counts in this file are historical and do not describe a successful R4B audit.

## Phase 03B R0 Identity Review security boundary

- **IDR-FE-01 — Route and navigation capability check implemented, review required.** Both prepared routes require the existing verified portal role and `verification.review`; menu visibility uses only current AUTH-002 capability context. Missing capability returns to the current user portal dashboard. This is defense-in-depth UI behavior, not Backend authorization.
- No identity endpoints were called, no real or synthetic CCCD values were introduced, and no reveal/decision UI or persistence was implemented. The placeholder contains no records.
- Backend source routes also require `verification.review`; reveal is no-store and the service audits before downstream commands. Runtime, effective deployed grants, resource scope, auditing dependency availability, and log/cache behavior were not exercised.
- **IDR-FE-02 — Multi-role policy discrepancy remains open.** Current Backend account validator accepts 1–3 roles while Frontend AUTH-002 schema accepts exactly one. Frontend remains fail-closed; no role selection or privilege ordering was added.
- Future reveal work must keep full identity data in ephemeral view state only, clear it on route/session exit, disable caching, and avoid logs/persistent storage. Decision work must use the contract same UUID idempotency key for a deliberate retry, preserve unknown-result state, and never convert network uncertainty into a second logical decision. Those lifecycle controls are outside this checkpoint.

## Phase 07A.1 R0 — masked queue read

- IDR-001 is called only through the configured shared Admin API client, after the existing role/capability route checks. Backend enforcement remains authoritative. The feature reads no token and implements no independent authentication recovery.
- The successful response is schema-validated before rendering. Only Backend-masked identity fields are displayed. The detail dialog uses the already-loaded masked item; no detail/reveal/decision path exists in the feature service.
- Requests are aborted on query/scope change and unmount. Results are applied only for the active request and same current user/session with `verification.review`; displayed queue data is cleared when that scope becomes invalid or changes. Results and selected details remain in React memory only.
- The feature adds no local/session storage, persisted store, logs, analytics, export, download, or clipboard action. API error bodies are not rendered; only the shared sanitized error state and trace ID may be displayed.
- No live request or identity record was accessed. Browser/runtime privacy behavior was not independently observed; see the Phase 07A.1 report. IDR-002 and IDR-003 remain outside scope.

## Phase 07A.1 R1 privacy and lifecycle hardening

- The inspected IDR OpenAPI guarantees only the final three CCCD digits are visible and DOB day/month are hidden while the year remains visible. The Backend mapper passes downstream masked strings through and does not validate their formatting. No precise name-mask grammar or downstream client source was available.
- The Frontend rejects a CCCD value with any digit before the final three or without a nonempty masked prefix. It rejects DOB values with numeric day/month groups and requires the sole numeric group to be a four-digit year. Name fields are required to be nonempty only; stricter syntax would be invented. Schema failures map to a generic safe error without logging or displaying identity values.
- Tests use synthetic strings only. No real CCCD, DOB or identity queue was retrieved.
- Query retries and authorization scope changes cancel obsolete requests; results are gated by the request lease and current verified scope. Selected details derive from the current query page and attempt only. This is unit/source evidence; authenticated browser behavior remains NOT_RUN.
- No IDR-002/003 request, persistence, analytics, export, clipboard, production Auth code, permission policy or Backend implementation was added or changed.
## Phase 07A.2 IDR-002 reveal safeguards

- The Frontend sends one explicit `POST /v1/internal/identity-reviews/{submissionId}/reveal` through the shared Admin API client after trimmed reason validation. No automatic retry, idempotency header, auth recovery, or replay is introduced.
- Backend source performs capability validation and audit-before-command. Audit failure fails closed; the shared route result helper sets `Cache-Control: no-store`. These are source findings; live header/audit behavior was not observed.
- Revealed values stay separate from masked queue/query data, held only in dialog-local state, hidden by user action or a 60-second UI deadline, and discarded on close/scope/query/submission changes. This does not guarantee JavaScript heap or DevTools erasure.
- Errors retain only safe Vietnamese categories and a syntax-allowlisted trace ID. No persistence, logs, analytics, exports, clipboard or printing were added.
- Synthetic tests only. Authenticated browser lifecycle, actual `no-store` header and audit runtime remain NOT_RUN. Backend source maps a not-pending conflict, but IDR-002 OpenAPI omits 409; the UI uses generic safe conflict text. No live or real identity data was accessed.


## Phase 07A.2 R1 lifecycle findings

- **P07A2-01:** Visibility previously scheduled multiple timeout chains. A feature-local timer now owns one handle, cancels before rescheduling, and generation-gates stale callbacks. The same fixed deadline is used after visibility changes. Deterministic fake-scheduler tests pass; browser visibility is NOT_RUN.
- **P07A2-02:** Removed the tautological submission comparison. Parent keys the dialog by scope, query, request revision and submission; each mounted instance owns an abortable attempt lifecycle invalidated on hide/unmount. API response-ID validation remains. Unit/source evidence, no component harness.
- **P07A2-03:** Request revisions distinguish A→B→A; stale rows stay masked but row and cursor actions are disabled until the latest matching request succeeds. Selection/dialog are invalidated by revision. Refresh failure retains masked rows with an error. Unit/source evidence, no browser E2E.
- **P07A2-04:** Reveal is offered only for pending_review. Approved/rejected remain masked and can refresh. A 409 gets safe refresh UI and no retry. Backend RevealAsync delegates to downstream and shared mapping translates IDENTITY_REVIEW_NOT_PENDING, but available downstream requirements describe this error only for decision and IDR-002 OpenAPI omits 409. Reveal state enforcement downstream remains unverified.
- **P07A2-05:** CorrelationExtensions uses W3C ActivityTraceId.ToString() or a random W3C trace ID. UI accepts exactly 32 lowercase hex characters; identity-like 12-digit and arbitrary strings are omitted. Synthetic coverage added.
- **P07A2-06:** Deterministic attempt/timer/revision behavior tests were added. Source checks verify React wiring but are not component/browser evidence.

Authorization, storage and audit boundaries are unchanged. No persistence/logging/analytics/export/clipboard/print; no real identity or live endpoint. React clearing is not secure memory erasure, and abort does not prove server processing/audit stopped.

## Phase 07A.3 R0 — IDR-003 decision security boundary

- The shared guarded Admin System/Staff dialog permits a decision only for a fresh pending queue row and the current verified `verification.review` actor/session scope. Admin Data routes and guards are unchanged.
- The user must select approve/reject, validate the optional/required normalized reason, review a masked-only summary, and explicitly confirm. A UUID key is generated at confirmation. No identity field is sent, and reason/key are kept only in in-memory component state.
- Timeout, network, malformed success and dependency/server failures remain uncertain. The active dialog retains the same attempt and key for a manually initiated identical retry; changing intent is blocked. Conflict/404 requires queue reconciliation. No automatic retry, replay or optimistic status/count update.
- On a matched successful response, the dialog clears reveal/reason state and closes; queue refresh begins separately. The UI distinguishes confirmed decision success from refresh failure.
- Backend source evidence: capability requirement and UUID header validation; StaffAudit is recorded before the downstream command; audit failure prevents dispatch. The audit outcome `requested` is not evidence of downstream success. The key is forwarded in the command; external Client Backend durable de-duplication and exactly-once behavior are not established here.
- Synthetic API/lifecycle tests only. No real identity data, live reveal, live decision, deployed audit, or authenticated browser runtime was accessed. Existing single-role/resource-scope limitations and IDR-002 409 discrepancy remain open.
