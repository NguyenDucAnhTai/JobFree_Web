# Phase 01 — Shared API Foundation

**Program:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2`
**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P01`
**Revision:** R2
**Execution date:** 2026-12-03
**State:** `REVIEW_REQUIRED` (R2 targeted corrections; no self-approval)

## Vietnamese executive summary

> **Current revision:** the R0 and R1 sections below are retained as historical evidence. R2 corrections and acceptance results are recorded at the end of this file; they do not repeat the Phase 00 inventory or start Phase 02.

Đã tạo client API dùng chung cho Admin, cấu hình origin riêng, giới hạn request vào tiền tố nội bộ đã có trong báo cáo kiểm kê, thêm ranh giới lấy token, chuẩn hóa loại lỗi, timeout, hủy request và chính sách không tự retry. Client cũ không còn tự lấy token từ `localStorage`, tự gắn idempotency key cho mọi thao tác ghi hoặc giả vờ có mock fallback.

Chưa tích hợp API nghiệp vụ, chưa triển khai đăng nhập, chưa thêm DTO/envelope/trace/pagination theo Backend. Clone Backend và tệp hợp đồng chính thức không có trong workspace hiện tại, nên các chi tiết wire-format cần chờ nguồn chính thức và review độc lập. Phase 02 chưa bắt đầu.

## Baseline and authorization

| Item | Evidence |
|---|---|
| Frontend root | `C:\Users\taing\OneDrive\Desktop\JobFree_Web` |
| Branch | `clone-all-screen` |
| Expected and current Frontend HEAD | `639ce8e66c0b7debcda553bdd3c39c23ef56b13b` |
| Backend last audited baseline | `dfd64eaa750fe77bac4101f3a66c41ded24481b0` (recorded in Phase 00 R3; not reverified in this run) |
| Current Backend clone | Not found at `C:\Users\taing\OneDrive\Desktop\jobfree-admin` or `C:\Users\taing\Desktop\jobfree-admin` |
| Working tree before edits | Existing user changes in 17 tracked documentation/UI files; none of the UI files were edited in Phase 01. |
| Authorization | This user-provided implementation task authorizes the scoped Frontend API foundation and docs. No separate Admin approval record or independent Phase 00 artifact verification was available. |

The repository `AGENTS.md` text was supplied by the user in the conversation; this report does not claim the file was automatically loaded. Relevant discovered skill files were read and applied: Ponytail, C2C Workflow, API Contract Integration, Security Review, Frontend Testing, Systematic Debugging and Admin UI Design. Runtime activation telemetry is unavailable, so no automatic skill activation is claimed.

## Source availability and contract authority

Phase 00 R3 records the Backend contract inventory under `/v1/internal` and identifies the Backend API contract as the primary authority. This execution could not inspect the contract itself: `docs/API-CONTRACT_v2.md` is absent from the Frontend checkout, and the Backend clone is unavailable. The Frontend supporting contract is a draft with a different base path; it was not used to invent Backend response types.

The implementation therefore uses only the previously audited internal prefix. It does not define a success/error envelope, pagination fields, trace header, endpoint DTO, wire timestamp shape, or money DTO. The canonical data guidance treats money as integer minor-unit VND, but the Backend wire serialization could not be verified. Do not send unsafe JavaScript-number money values through an endpoint until the official contract establishes its representation.

## Existing API architecture

- Public API remains on `src/api/axios.config.ts`, `src/api/httpClient.api.ts` and `VITE_API_URL`; those files were not changed.
- Admin previously had a Fetch wrapper at `src/admin/services/apiClient.ts` which read `admin_token` from local storage, generated idempotency keys on all mutations, and exposed an ineffective mock-fallback option.
- No source call sites for `apiClient.fetch` or its `ApiError` export were found before replacement. The wrapper export is retained as a compatibility entry point.
- Axios was already installed (`axios@^1.18.1`). No dependency, package or lockfile change was made.
- Existing Admin auth context has mock/local-storage behavior. Phase 01 does not turn that state into a trusted production token source.

## Implemented architecture

```text
Admin business module (future)
       │ typed request / params / body / AbortSignal
       ▼
src/api/admin/adminApi.config.ts
  origin config + token-provider seam
       │
       ▼
src/api/admin/adminApiClient.ts
  origin/path checks → Bearer token → Axios
  timeout / cancellation / response / safe error
       │
       ▼
Backend origin + /v1/internal/...

Public app ── existing src/api/axios.config.ts (unchanged)
```

### Configuration and security behavior

- Admin origin uses `VITE_ADMIN_API_ORIGIN`, not the Public `VITE_API_URL`.
- The origin must be HTTPS except loopback development HTTP; it cannot contain credentials, a path, query or fragment. Production configuration additionally requires an `https://` value.
- The client owns the `/v1/internal/` base path. Callers provide only relative endpoint paths; absolute/external URLs, backslashes, query/fragment text, dot traversal and repeated prefix are rejected.
- Cookies are disabled (`withCredentials: false`). The caller cannot override the provider's Authorization header.
- The provider is configurable through `configureAdminTokenProvider`. It defaults to `null`; requests fail before dispatch until a later approved auth integration supplies a current token.
- No token storage, token refresh, logout behavior, principal, role mapping or authorization decision is implemented.

### Request, response and error behavior

- A typed request method accepts `GET`, `POST`, `PUT`, `PATCH` and `DELETE`, plus Axios query params, body, headers, `AbortSignal` and an optional timeout.
- Default timeout is 20 seconds. A caller can cancel through `AbortSignal`. No request is retried automatically, including reads; mutations and financial operations are never blindly replayed.
- Axios serializes JSON request bodies. The raw response body is returned unchanged, including text and empty `204` responses (`undefined`). Generic TypeScript response types are compile-time claims, not runtime validation.
- `AdminApiError` categorizes authentication, cancellation, conflict, forbidden, generic HTTP, invalid response, network, not found, rate limit, server and validation errors. User-facing messages are generic. HTTP status, Axios code, raw response body and response headers remain available to controlled code; do not render raw details directly.
- Backend error codes and trace identifiers are not interpreted because their exact contract fields were unavailable; raw body/headers are preserved. 403 does not automatically log out. Invalid-response classification covers malformed JSON with a JSON content type; a contract-specific schema parser is not included.

### Business-module organization

No empty module scaffolding or business service was added. Future endpoint work should live in the existing owning module (for example `src/admin/modules/analytics/`) with its contract-derived DTO/schema and service. Shared transport stays in `src/api/admin/`; portal roles should share it. Do not mark API inventory rows integrated until a feature service, behavior and endpoint-specific tests are actually implemented.

### Source evidence index

| Source span | Implemented evidence |
|---|---|
| `src/api/admin/adminApiClient.ts:8-70` | Internal prefix, timeout constant, normalized error type, token-provider type, request config and client interface. |
| `src/api/admin/adminApiClient.ts:76-113` | JSON/text response parser and origin validation. |
| `src/api/admin/adminApiClient.ts:115-150` | Relative path, duplicate prefix, traversal and encoded separator validation. |
| `src/api/admin/adminApiClient.ts:152-195` | Error classification and preservation of status, body and opaque response headers. |
| `src/api/admin/adminApiClient.ts:197-251` | Axios instance, no-cookie configuration, timeout/cancellation and request dispatch. |
| `src/api/admin/adminApi.config.ts:7-35` | Default fail-closed provider, provider configuration, environment origin and lazy shared client. |
| `src/admin/services/apiClient.ts:1-22` | Legacy Admin wrapper delegates to shared client; no localStorage token or mock fallback. |
| `src/api/admin/adminApiClient.test.mjs:1-129` | Eight local adapter-backed tests; no live network. |
| `.env.example:1-3` | Public API variable preserved; Admin origin variable documented without a fabricated host. |

## Tests and validation

`src/api/admin/adminApiClient.test.mjs` uses Node's built-in `node:test` plus an injected Axios adapter. It checks origin/path safety, provider-token behavior, headers, params, body serialization, signal/timeout config, text and 204 responses, safe error categorization, and absence of automatic retries. It makes no network request and uses no new test dependency.

| Check | Command | Result |
|---|---|---|
| Build (TypeScript + Landing + Admin) | `npm run build` | **PASS**, exit 0. TypeScript and both bundles completed. Vite reported the public JS bundle exceeds 500 kB. |
| Lint | `npm run lint` | **FAIL**, exit 1: 11 errors in 7 pre-existing Admin files, matching the Phase 00 baseline. None is in a Phase 01 changed source file. |
| Changed-file lint | `node_modules/.bin/eslint.cmd src/api/admin/adminApiClient.ts src/api/admin/adminApi.config.ts src/api/admin/adminApiClient.test.mjs src/admin/services/apiClient.ts` | **PASS**, exit 0. |
| Foundation tests | `node --experimental-strip-types --test src/api/admin/adminApiClient.test.mjs` | **PASS**, exit 0; 8 tests passed, 0 failed. Node 22.23.3 built-in test runner; no dependency installed. |
| Diff whitespace | `git diff --check` | **PASS**, exit 0. Git emitted line-ending notices for pre-existing modified files; no whitespace error. |
| Runtime / live Backend | Not run | No request sent; origin and Backend runtime not available/authorized for this phase. |
| Browser / deployed behavior | Not run | No visual or deployment claim. |

## Acceptance criteria disposition

| Criterion | Result |
|---|---|
| Baselines and existing changes recorded | PARTIAL — Frontend verified; Backend is only the last audited commit, not current-run verified. Existing user edits were preserved by scope. |
| Admin API configuration isolated | IMPLEMENTED |
| Shared HTTP methods, query/body, cancellation, timeout, text/empty response | IMPLEMENTED; see code tests and final validation results. |
| Internal path/origin restriction and token-provider boundary | IMPLEMENTED; no live redirect behavior was verified. |
| Public client behavior preserved | IMPLEMENTED — public API files unchanged. |
| Verified shared Backend envelope/DTO/pagination/trace types | BLOCKED — official contract file unavailable; no fields invented. |
| Error normalization | PARTIAL — safe status/network classes implemented; exact Backend codes/trace IDs remain unavailable. |
| Conservative retries and mutation safety | IMPLEMENTED — automatic retry disabled; no global idempotency header. Endpoint-specific policy awaits each contract. |
| Monetary wire precision | PARTIAL / BLOCKED — no money DTO or explicit numeric conversion added, but generic `JSON.parse` can lose precision if Backend emits large integers as JSON numbers. Do not integrate Finance until the official contract confirms string serialization or a safe parser is approved. |
| Business module architecture | READY FOR REVIEW — no empty scaffolding or business API integration. |
| Production mock fallback prohibited | IMPLEMENTED in the shared legacy Admin wrapper; no silent fixture fallback. Existing Admin demo-auth UI remains out of scope. |
| Build/lint/new-defect status | Build PASS; full lint has 11 baseline errors in 7 untouched Admin files; changed-file lint PASS. |

## Changed files

- `.env.example`
- `src/api/admin/adminApiClient.ts`
- `src/api/admin/adminApi.config.ts`
- `src/api/admin/adminApiClient.test.mjs`
- `src/admin/services/apiClient.ts`
- `docs/admin-integration/MASTER_PLAN.md`
- `docs/admin-integration/INTEGRATION_PROGRESS.md`
- `docs/admin-integration/DEPENDENCY_MATRIX.md`
- `docs/admin-integration/BE_FE_ALIGNMENT.md`
- `docs/admin-integration/SECURITY_FINDINGS.md`
- `docs/admin-integration/TEST_MATRIX.csv`
- `docs/admin-integration/phases/PHASE_01_REPORT.md`
- `docs/admin-integration/learning/PHASE_01_LEARNING_GUIDE.md`

No files deleted. No package/dependency changes. No Public source, Backend source, schema, API inventory row, endpoint integration matrix row, Admin authentication business logic, or landing component was changed. The endpoint CSVs remain unchanged because transport infrastructure adds zero implemented endpoint IDs.

## Phase 02 prerequisites and blockers

1. Make the current official Backend contract/OpenAPI and Backend source revision available; verify origin and `/v1/internal` against that current source.
2. Resolve contract-level response/error, trace, pagination, datetime and money serialization details before adding DTOs or feature calls.
3. Implement Phase 02 approved session/token lifecycle and configure the token provider; do not source tokens from legacy local storage.
4. Keep AUTH-002/runtime, role selection, permission invalidation and resource-scope decisions closed until authoritative evidence and negative tests exist.
5. Obtain independent review of this Phase 01 diff. No Phase 02 work, commit or push was performed.

## Final validation results

Build, full lint, changed-file lint, test, and diff-check results above were run against the final implementation source. No live Backend or browser check was run.

## Phase 01 R1 — current implementation and review disposition

This revision supersedes the R0 limitations below where they state the Backend contract/source was unavailable, shared envelope/Problem Details types were blocked, money wire format was unknown, or error/trace fields were uninterpreted. The R0 evidence remains a record of the prior iteration.

### Review findings

| Finding | Evidence / correction | Verification / disposition |
|---|---|---|
| P01-01: Axios `ERR_BAD_RESPONSE` misclassified before HTTP status | `src/api/admin/adminApiClient.ts`, `normalizeError` and `parseJsonResponse`: valid HTTP status is retained; JSON Problem Details are decoded for error responses; 503 maps to `dependency-unavailable`; malformed JSON uses `ERR_INVALID_JSON_RESPONSE` and remains `invalid-response` even when status is 500. | 500/503 `ERR_BAD_RESPONSE` and malformed 500 JSON adapter tests PASS; status, Backend `code`, trace ID, raw data and headers retained. ADDRESSED. |
| P01-02: Foundation coverage gaps | `src/api/admin/adminApiClient.test.mjs` preserves prior cases and adds 400/422, 401/403/404/409/429/500/503, JSON error body, token wait cancellation, path control chars and int64 money. | 11/11 Node tests PASS; no real network/credentials. ADDRESSED. |
| P01-03: no contract-backed money primitives | `src/api/admin/adminApi.types.ts`: `MoneyDtoSchema` and `SignedMoneyDtoSchema` preserve amount as a string, restrict unsigned/signed values to C# int64 boundaries, and do not convert through Number. | Precision/negative/range tests PASS, including `9007199254740993`. ADDRESSED; no Finance service was added. |
| P01-04: no shared envelope/pagination types | Same file defines `ApiEnvelope`, `ApiMeta`, `ApiCursorEnvelope`/`CursorPage`, and `ApiPagedEnvelope`/`NumberPage` using the verified Backend camelCase fields and nullable cursor. | Build and tests PASS. Caller retains raw endpoint response; no blanket envelope unwrapping. ADDRESSED. |
| P01-05: no Backend Problem Details support | Same file types standard fields plus `code`, `traceId`, `errors`, `currentVersion`; `normalizeError` separately stores transport code and extracts Backend code/trace. | Tests assert code/trace preservation and safe user-facing message. ADDRESSED; raw payload is retained only for controlled code, not rendered by the transport. |
| P01-06: legacy wrapper compatibility unknown | `src/admin/services/apiClient.ts` call-site audit found no `apiClient.fetch` consumers. Wrapper still passes method/body/headers/signal to shared client. | No consumer break found. `RequestInit` options other than these are not forwarded; documented in learning guide. No unrelated migration. REVIEWED; known limitation recorded. |
| P01-07: URL/session boundary gaps | `normalizePath` rejects ASCII control chars in addition to external/absolute URLs, duplicate prefix, traversal, encoded separators, query/fragment and backslash. Token wait races AbortSignal; provider fail-closed retained. | Local tests verify rejected input and cancellation before network dispatch. Browser redirect behavior remains NOT_TESTED; no auth lifecycle added. ADDRESSED within Foundation scope. |
| P01-08: Backend baseline gate | Replacement Backend and official contract were inspected; R4 report records source evidence, exact missing IDs, hashes and provenance limitation. | Contract-dependent shared primitives no longer blocked. Runtime/commit authenticity remain unverified. ADDRESSED for static reconciliation only. |
| P01-09: learning guide stale | `docs/admin-integration/learning/PHASE_01_LEARNING_GUIDE.md` rewritten against R1 implementation and actual Backend DTOs, preserving diagrams, walkthrough, five exercises and separate answers. | Markdown/source references checked; final whitespace check pending below. ADDRESSED. |
| P01-10: ownership/authorization | User authorized this scoped Phase 00/01 revision. No Admin business UI/auth lifecycle or Backend change was made. A separate Admin owner approval was not supplied and is not represented as obtained. | No product-policy decision or Phase 02 authorization inferred. RECORDED. |

### Current source behavior

- `src/api/admin/adminApiClient.ts`: `normalizeError` distinguishes HTTP 500/503 from malformed JSON; `normalizePath` also blocks ASCII controls; `request` rejects cancellation during token acquisition before dispatch. No retry or global idempotency header is added.
- `src/api/admin/adminApi.types.ts`: exact shared success envelopes, cursor/page-number metadata, Problem Details fields and signed/unsigned money schemas. No all-endpoint DTO generation and no global lossless JSON parser.
- `src/api/admin/adminApiClient.test.mjs`: 11 Node adapter tests; all are mock transport, not Backend tests.
- `src/api/admin/adminApi.config.ts`: provider remains `null` by default; no Frontend auth/session lifecycle was introduced.
- `src/admin/services/apiClient.ts`: compatibility wrapper unchanged in R1; no source call sites found.
- `docs/admin-integration/learning/PHASE_01_LEARNING_GUIDE.md`: current implementation guide; examples are marked illustrative when not implemented.

### Current verification

| Check | Command | Result |
|---|---|---|
| TypeScript + Landing + Admin builds | `npm run build` | PASS, exit 0; both Vite builds complete. Vite reports the existing >500 kB bundle advisory. |
| Foundation tests | `node --experimental-strip-types --test src/api/admin/adminApiClient.test.mjs` | PASS, 11 passed, 0 failed. |
| Full lint | `npm run lint` | FAIL, exit 1: 11 errors in 7 existing, unchanged Admin files (`AdminAuthContext.tsx`, `PayOSRealtimeView.tsx`, `useAdminLogin.ts`, `RefundsWithdrawalsPage.tsx`, `WalletsTransactionsPage.tsx`, `ManualAssignmentPage.tsx`, `types/common.ts`); no error in changed API files. |
| Changed-file lint | `node_modules/.bin/eslint.cmd src/api/admin/adminApiClient.ts src/api/admin/adminApi.types.ts src/api/admin/adminApiClient.test.mjs src/admin/services/apiClient.ts` | PASS, exit 0. |
| CSV structure / IDs | PowerShell `Import-Csv` and uniqueness checks on four CSVs | PASS: 181 inventory IDs, 181 integration IDs, 85 capability rows, 373 test rows; no duplicate endpoint IDs; 159 route rows including 2 health, 21 no-route and 1 conditional. |
| `git diff --check` and untracked-file whitespace | `git diff --check` plus trailing-whitespace scan of new API/docs files | PASS. Git emitted only line-ending normalization notices for pre-existing modified files. |
| Backend test/build, live API, database, browser redirect, E2E | NOT_RUN; no runtime environment/credential was used. |

### Changed in this revision

- Frontend source: `src/api/admin/adminApiClient.ts`; added `src/api/admin/adminApi.types.ts`; `src/api/admin/adminApiClient.test.mjs`.
- Learning guide: `docs/admin-integration/learning/PHASE_01_LEARNING_GUIDE.md`.
- Phase 00 evidence artifacts updated in place: `API_INVENTORY.csv`, `API_INTEGRATION_MATRIX.csv`, `BE_FE_ALIGNMENT.md`, `AUTHORIZATION_ARCHITECTURE.md`, `ROLE_PERMISSION_MATRIX.md`, `CAPABILITY_ACCESS_MATRIX.csv`, `DEPENDENCY_MATRIX.md`, `SECURITY_FINDINGS.md`, `MASTER_PLAN.md`, `INTEGRATION_PROGRESS.md`, `TEST_MATRIX.csv`, `phases/PHASE_00_REPORT.md`.
- The above Phase 00 documents were already modified before this revision. R4 notes were appended/rows updated in-place; no unrelated working-tree changes were discarded.
- No dependency/lockfile, Public source, Backend source, database, Admin UI, Admin auth implementation, or business feature changed.

### R1 readiness

Phase 01 is `REVIEW_REQUIRED`; it is not self-approved. Phase 00 is `PARTIAL / REVIEW_REQUIRED` because Backend runtime/build/tests, live DB grants, 21 missing routes, complete OpenAPI publication and archive provenance remain open. Phase 02 has not started. No commit or push was made.

## Phase 01 R2 — final Foundation hardening

### P01-11 — Money schema validation

The verified Backend contract restricts `currency` to `VND`; `NonnegativeAmount` is a canonical integer string from `0` through `9223372036854775807`, max length 19, without leading zeros. Backend `SignedMoneyDto` serializes C# `long` as a string, so the signed schema accepts canonical signed int64 values through `-9223372036854775808`, with max length 20. `src/api/admin/adminApi.types.ts` now validates VND literally, checks canonical syntax/length before `BigInt`, catches conversion exceptions, and keeps the returned amount as a string. No money is converted through JavaScript `Number`.

`src/api/admin/adminApiClient.test.mjs` checks zero, positive and negative signed values; values above `Number.MAX_SAFE_INTEGER`; both int64 limits and overflow; empty, alphabetic, decimal, scientific, whitespace, leading-zero, plus-sign and negative-zero forms; invalid/empty currency; and non-string amount. Invalid input is verified through `safeParse` without an uncaught exception.

### P01-12 — Response envelope fixtures

Four adapter tests feed JSON text through the transport for `ApiEnvelope`, cursor envelopes with both non-null and null cursors, and `ApiPagedEnvelope`. They assert `data`, `meta.traceId`, `meta.generatedAt`, `page`, nullable cursor, and an exact money string above `Number.MAX_SAFE_INTEGER`. Each asserts the response remains wrapped; the transport does not unwrap `data` or perform generic runtime envelope validation. No endpoint DTO was introduced.

### P01-13 — Session lifecycle carry-forward

The following remain unimplemented and unverified; carry them to Phase 02 and Phase 16 as applicable: logout while token acquisition is pending; account switching and stale responses; session-scoped cache cleanup; expired/revoked access tokens; browser redirects; cross-origin Authorization behavior; cancellation of old-session requests. R2 adds no Supabase authentication or token refresh.

### R2 validation

| Check | Result |
|---|---|
| `npm run build` | PASS; TypeScript, public Vite build, and Admin Vite build. Existing large-chunk warnings only. |
| `npm run lint` | FAIL at unchanged baseline: 11 errors across 7 legacy Admin files; none in R2 files. |
| Targeted ESLint (`adminApi.types.ts`, `adminApiClient.test.mjs`) | PASS; exit 0. |
| `node --experimental-strip-types --test src/api/admin/adminApiClient.test.mjs` | PASS; 15 tests, 0 failed. |
| `git diff --check` | PASS; exit 0. |
| `TEST_MATRIX.csv` | PASS; 375 rows parsed with 11 columns; P01-API-008/009 present. |
| Git preservation | PASS; branch `clone-all-screen`, HEAD `639ce8e66c0b7debcda553bdd3c39c23ef56b13b`; no staged changes. Existing unrelated working-tree changes preserved. |
Phase 00 review is recorded as `ACCEPT_WITH_LIMITATIONS` in its report. At the start of the R2 handoff, Phase 01 was `REVIEW_REQUIRED`; the independent review disposition supplied with Phase 02 R0 is now recorded below. No Backend, Public, Landing, authentication, dependency, or business-feature code was changed in Phase 01. No commit or push was made.

## Independent review disposition — Phase 01 R2

**Reviewer verdict supplied with Phase 02 R0:** `ACCEPT_WITH_LIMITATIONS`. P01-11 and P01-12 were accepted; P01-13 was accepted as carry-forward. The review reports TypeScript and both Vite builds PASS, 15/15 Foundation tests PASS, changed-file lint PASS, full lint at the known baseline of 11 errors across 7 legacy Admin files, and Backend runtime verification NOT_RUN. This records the supplied review outcome; it does not claim a new independent review was performed in this execution session. Carry-forward remains: session lifecycle and stale-response protections are not implemented or runtime-verified.
