# Phase 07A.1 — IDR-001 Masked Identity Review Queue

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P07A_1`
**Revision:** R0
**State:** `REVIEW_REQUIRED / PARTIAL`
**Phase 07A.2:** `NOT_STARTED`

## Baseline and Backend evidence

- Frontend workspace: `JobFree_Web`; branch `feat/admin-identity-verification`; HEAD `1fa7d7bbc2f5afb515b2bbca70deaa5b8b5a7ff7`. These differ from the task's recorded branch/HEAD (`feat/admin-auth-rbac-integration` / `97e0caa1103c0f1675f36b79f5995400fbc564c3`); the current checkout was preserved. The working tree was clean before this task; no staged changes existed.
- Backend snapshot: `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`, extracted source without `.git` metadata. The task's archive identity cannot be independently tied to this directory; no Backend Git HEAD is claimed.
- Contract: `openapi/admin/jobfree-admin-identity-review-v0.1.yaml`; SHA-256 `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`.
- Read-only source inspected: `IdentityReviewEndpoints.cs` (SHA-256 `6F9850DCBF65E983139AE8F88A01B748E797B9A109E765839428E8819040CEFD`), `IdentityReviewService.cs` (SHA-256 `98E6A1BC784FF6F0999B1E02DC33D0EDFA58F508C225CAB66F2A6E7DE82F9C95`), mapper, list request/response/item DTOs, validator, OpenAPI response schemas and `ClientQueries.IdentityReviewsList` identifier.
- IDR-001 is `GET /v1/internal/identity-reviews`, guarded by `verification.review`. Query defaults are `status=pending_review`, `limit=50`; roles are `worker|employer`; cursor is opaque and max 512 characters; limit is 1–100. The required list envelope contains `data.items`, nullable `data.nextCursor`, and `meta.traceId/generatedAt`. Required identity fields, UUID/date-time formats, lowercase enum values and nullable decision metadata match the inspected DTO/OpenAPI. The mapper reads the downstream `identity_reviews_list.v1` response and maps masked data. This does not prove deployed runtime behavior.

## Implementation

- Replaced the unavailable page with `src/features/identity-review/IdentityReview.page.tsx`, shared by the existing Admin System and Staff routes. Existing authentication, role and capability route guards remain unchanged. Admin Data still has no route or menu entry.
- `identity-review.api.ts` is the only feature service; it uses existing `adminApi` and sends only GET IDR-001. It validates query bounds and the complete success envelope/item shape with the already-installed Zod. Malformed success bodies become a generic `invalid-response` error without exposing parser details.
- The page provides the three contract status tabs, role and 20/50/100 page-size filters, manual refresh, loading skeleton, empty/error/stale-refresh states, compact shared Admin table, opaque cursor Next/Previous navigation and a masked-only detail dialog.
- `identity-review.pagination.ts` keeps a local cursor stack and rejects a repeated cursor. Query/filter changes reset the stack. A 400/422 response for a cursor query recovers to the first page with a short notice; there is no retry loop or fabricated page count.
- Results render only for their exact query key. The queue component is keyed to the current user/session/capability scope; scope change unmounts its queue state and aborts the request. Each response must also match the active request ID, non-aborted signal and current verified capability scope. Dialog details are selected by ID from the current page, not copied as a second record state.
- Masked values are rendered exactly as returned. UUIDs are not presented as user names or reviewer names. No raw ID is reconstructed, and no sensitive detail/reveal/decision API is present.
- No dependency was installed or upgraded. No Auth, Public, Backend, database, legacy Admin, Admin Data, or Staff shell migration was performed.

## Verification

| Check | Result |
|---|---|
| Focused IDR API/pagination/route tests | PASS — 10/10; 9 new tests plus the existing route test. |
| Full Node regression suite (`node --experimental-strip-types --test --test-concurrency=1`) | FAIL — 102/103; `same-account session replacement revalidates and rejects old context` failed (expected session id, got `undefined`); it also failed when `src/stores/auth.store.test.mjs` ran alone (31/32). Auth source/tests were not changed. |
| `npm run build` | PASS — TypeScript, Landing Vite build and Admin Vite build; normal Vite native-loader and large-chunk warnings. |
| Targeted ESLint | PASS — all changed TS/TSX/MJS source and test files. |
| `npm run lint` | FAIL — 11 errors in seven unchanged legacy `src/admin/**` files; no IDR or changed route errors in final run. |
| `npm ls --depth=0` | PASS; existing dependency tree resolved, no manifest/lock changes. |
| `npm audit --json` | BLOCKED — registry lookup failed with `ENOTFOUND registry.npmjs.org`; no audit result. |
| `git diff --check` and new-file whitespace scan | PASS after removing trailing Markdown spaces; no files staged. |
| Live API and authenticated browser | NOT_RUN — the task requires explicit user authorization for a test queue; none was given. No login bypass or real identity record access was attempted. |

## Acceptance criteria

| AC | Disposition | Evidence |
|---|---|---|
| AC01 workspace and Backend contract verified | PASS WITH LIMITATION | Frontend baseline and OpenAPI hash/source inspected; extracted Backend has no Git metadata; runtime unknown. |
| AC02 Authentication preserved | PASS | No Auth implementation changed. |
| AC03 existing role/capability guards preserved | PASS | Existing two protected route definitions unchanged except lazy page target. |
| AC04 one feature for both portals | PASS | Both existing route modules lazy-load the same `IdentityReview.page`. |
| AC05 shared Admin API client | PASS | Feature calls only `adminApi` through the existing client. |
| AC06 contract query parameters | PASS | Defaults, optional role/cursor and limit bounds validated and tested. |
| AC07 response validation | PASS | Zod validates envelope, metadata, item fields, formats, enums and nullability. |
| AC08 masked values preserved | PASS | Display uses Backend masked values verbatim; synthetic masked test fixture only. |
| AC09 status filter | PASS | Three shared accessible tabs map to exact lowercase contract values. |
| AC10 role filter | PASS | All omits role; Worker/Employer map to `worker`/`employer`. |
| AC11 cursor pagination | PASS | Opaque cursors, next-only when supplied, local previous stack, duplicate protection; no global totals. |
| AC12 filters reset cursor | PASS | Status, role and limit handlers reset the cursor stack. |
| AC13 loading/empty/error | PASS | Shared table skeleton, truthful empty state and shared safe error state. |
| AC14 refresh/retry | PASS | Manual refresh and shared retry; current page is retained during a same-query refresh. |
| AC15 stale responses rejected | PASS | AbortController, request sequence and current scope checks; pure tests. |
| AC16 authorization loss clears queue | PASS BY DESIGN / NOT BROWSER-VERIFIED | Capability/session changes key out and unmount queue component; current result is not rendered and request cleanup aborts. Unit coverage checks stale/revoked/changed scope predicate. |
| AC17 masked detail dialog | PASS | Shared accessible dialog uses selected item from the current response page only. |
| AC18 no unsupported search/sort/totals | PASS | No search, unsupported sort, totalCount or totalPages. |
| AC19 no persistence/logging | PASS BY SOURCE REVIEW | No browser storage, persisted store, logger, analytics, export or clipboard use added. |
| AC20 no reveal request | PASS | Feature API exposes only `GET identity-reviews`; static test checks no reveal call. |
| AC21 no decision request | PASS | Feature API exposes no decision call; static test checks no decision call. |
| AC22 JobFree visual system | PASS BY SOURCE / NOT VISUALLY ACCEPTED | Existing Admin page/theme/table/filter/tab/dialog components reused; browser inspection unavailable. |
| AC23 full regression | FAIL | One pre-existing Auth test failed in full and isolated runs; details above. |
| AC24 build/lint | PARTIAL | Build and final targeted lint pass; full lint retains legacy errors. |
| AC25 runtime/browser evidence | NOT_RUN | No test queue authorization; no authenticated browser interaction. |
| AC26 no unauthorized changes | PASS | Diff limited to IDR feature/routes/docs/inventories/tests; no dependency, auth, Public or Backend edits. |
| AC27 IDR-002/003 remain NOT_STARTED | PASS | No reveal/decision implementation or request. |

## Manual verification after independent review

1. Sign in through the existing login flow with an authorized Admin System or Staff account that has `verification.review`.
2. Open `/admin-system/identity-reviews` or `/cskh/identity-reviews`; confirm the initial GET uses `status=pending_review&limit=50` and that only masked values appear.
3. Change each status tab and role/page-size filter; confirm the request query matches and cursor navigation restarts at the first page.
4. Use Next only when the response returns `nextCursor`, then Previous; verify no total count is shown. Use refresh and retry on a test environment.
5. Open and close “Xem hồ sơ”; verify it displays only masked fields from the list response. Confirm Admin Data remains inaccessible and no reveal/decision request is sent.
6. Review mobile/table overflow, focus, keyboard tabs and dialog focus/dismissal using synthetic/test records only. Do not capture screenshots with real identity values.

**Stop:** wait for independent review. IDR-002 and Phase 07A.2 have not started.

## R1 — Independent review corrections

This section supersedes R0 dispositions where they differ. R0 changes were preserved and no IDR-002/003 or unrelated feature work was started.

### Finding dispositions

| Finding | R1 disposition and evidence |
|---|---|
| P07A1-01 Auth regression | **Resolved in test harness; no production Auth defect confirmed.** Exact test reproduced at `src/stores/auth.store.test.mjs:255` with expected `sessionId` and actual `undefined` at line 272. Auth Store source shows `TOKEN_REFRESHED` immediately rotates the request scope and enters `verifying-session`, then schedules the new verification with `setTimeout(..., 0)`. The test awaited `setImmediate`, which is not a completion signal for that timer. It now awaits the first context request and the observable authenticated store state; it verifies old context cancellation, denied capability/API access during revalidation, and only the new context can authenticate. Five independent exact runs passed. No production Auth code changed. |
| P07A1-02 Mask validation | **Resolved defensively with documented limits.** `identity-review.api.ts` requires a non-empty masking prefix and exactly three trailing CCCD digits; DOB values must contain only one numeric group and that group must be a four-digit year. Names are checked only for non-empty text because no exact mask format is specified. Invalid responses map to the existing generic `invalid-response`; values and parser details are not included. Synthetic schema tests cover formats and rejection cases. |
| P07A1-03 Stable layout | **Resolved by source and unit evidence.** Authorized users retain tabs, role/page-size filters and refresh. The loading skeleton, error/pagination recovery and table now live inside a stable list section; filters no longer return early. Browser layout was not inspected. |
| P07A1-04 Retry lifecycle | **Resolved by source and lifecycle tests.** Errors are keyed by query plus attempt version, so retry clears the prior error immediately and visibly enters pending/refreshing state. Refresh/retry controls disable while loading/refreshing. The lifecycle aborts the prior request and stale results are rejected. Selected detail is scoped to the active query and request version and derived only from current page data. |
| P07A1-05 Cursor classification | **Resolved.** Backend contract/OpenAPI defines no cursor-specific error code. A 400/422 validation response on a cursor query therefore receives neutral pagination wording and a user-operated “Về trang đầu” action; no expiry claim, automatic cursor reset or retry loop remains. |
| P07A1-06 Behavioral coverage | **Resolved within the existing Node test harness.** Lifecycle tests exercise superseding filter requests, abort signals, out-of-order completion, retry attempt replacement, authorization scope loss and selected-detail disappearance. Auth replacement test now checks observable Auth Store state and cancelled old context. No component/browser testing framework was added. |
| P07A1-07 Terminology/theme | **Resolved by source.** Detail description now reads “Thông tin cá nhân được che để bảo vệ quyền riêng tư của người dùng.” The feature remains under `AdminPage` and reuses the existing Admin theme scope for both existing route owners; neither shell was migrated. Portal rendering is not browser-verified. |

### Masking contract evidence and limits

The inspected OpenAPI guarantees the ID number exposes only its last three digits and that date-of-birth day/month are hidden while year remains visible. The Backend mapper passes masked fields from its downstream client and does not validate the mask format. Backend tests use synthetic masked fixtures. No precise name-mask grammar or downstream client implementation is available. The Frontend therefore applies only the documented CCCD/DOB checks and non-empty name checks. No real identity data was accessed.

### R1 verification

| Check | Result |
|---|---|
| Exact same-account Auth test | PASS — 5/5 independent runs after the test correction. |
| Auth suite | PASS — 32/32. |
| Focused IDR API, lifecycle, and route suite | PASS — 14/14. |
| Full serialized regression (`node --experimental-strip-types --test --test-concurrency=1`) | PASS — 107/107. |
| Full normal regression (`node --experimental-strip-types --test`) | PASS — 107/107. |
| `npm run build` | PASS — TypeScript plus Landing and Admin builds; existing Vite native-loader and large-chunk warnings remain. |
| Targeted ESLint | PASS — all changed source/test files. |
| `npm run lint` | PARTIAL — same 11 legacy errors across seven unchanged `src/admin/**` files; no changed-file findings. |
| `npm ls --depth=0` | PASS — dependency tree resolves; no dependency or lockfile changes. |
| `npm audit --json` | BLOCKED — registry DNS `ENOTFOUND registry.npmjs.org`; no vulnerability result obtained. |
| Live API / authenticated browser | NOT_RUN — no identity-queue authorization or test account was supplied; no login bypass or live PII request. |

### R1 changed files

- `src/stores/auth.store.test.mjs` — deterministic same-account replacement assertions; production Auth Store unchanged.
- `src/features/identity-review/IdentityReview.page.tsx` — stable loading/error region, retry attempt state, neutral cursor recovery, query-scoped selected details and user-facing privacy text.
- `src/features/identity-review/identity-review.api.ts` — defensive CCCD, DOB and non-empty name validation.
- `src/features/identity-review/identity-review.pagination.ts` — minimal request lifecycle and current-page selected-item helpers.
- `src/features/identity-review/identity-review.api.test.mjs` — synthetic privacy, stale/cancelled request, retry lifecycle and detail invalidation coverage.
- This report, the learning guide, `SECURITY_FINDINGS.md`, `INTEGRATION_PROGRESS.md`, `TEST_MATRIX.csv`, and `BE_FE_ALIGNMENT.md`.

R1 adds no dependencies and changes no package files, public code, Backend code, Auth production source, database, Admin Data route or portal shell. Existing R0 working-tree changes remain uncommitted and unstaged.

### Acceptance summary

AC01–AC02: PASS — exact failure and stack reproduced; scheduling/test synchronization cause established from source and deterministic test evidence.

AC03–AC05: PASS — test-only correction; Auth authorization and fail-closed behavior retained and asserted.

AC06–AC07: PASS WITH CONTRACT LIMIT — documented CCCD/DOB constraints enforced; names only checked for non-empty strings because mask syntax is unspecified; invalid body is not exposed.

AC08–AC11: PASS BY SOURCE/UNIT TEST — stable filters, attempt-scoped retry, neutral cursor action and request lifecycle are covered; not a browser-level claim.

AC12–AC13: PASS — user-facing wording corrected; existing shared feature and Admin theme ownership retained.

AC14–AC15: PASS — 107/107 full regression, build and focused lint passed. Full lint retains 11 pre-existing legacy errors.

AC16: PASS — runtime/browser and registry audit limitations are explicitly stated.

AC17: PASS — no production Auth, public, Backend, database, dependency, shell or inventory scope was changed.

AC18: PASS — IDR-002, IDR-003 and Phase 07A.2 remain NOT_STARTED.

**Stop:** R1 is ready for independent review only. No phase advancement is authorized.
