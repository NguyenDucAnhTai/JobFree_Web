# Phase 07A.1 Learning Guide — Identity Review Queue

This guide describes the implemented IDR-001 masked queue only. It does not describe deployed runtime behavior. No reveal or decision flow is implemented.

## 1. What was implemented

One shared Admin System/Staff page loads `GET /v1/internal/identity-reviews`, validates the query and response, shows Backend-masked rows, supports status/role/page-size filters, cursor navigation, refresh/retry, and a masked-only detail dialog.

## 2. Architecture

```mermaid
flowchart LR
  R1[Admin System guarded route] --> P[IdentityReviewPage]
  R2[Staff guarded route] --> P
  P --> A[Current auth store and capability]
  P --> Q[IdentityReviewQueue]
  Q --> S[identityReviewApi.list]
  S --> C[shared adminApi client]
  C --> B[Backend IDR-001]
  B --> E[validated masked envelope]
  E --> Q
  Q --> U[shared Admin tabs, table, async state, dialog]
```

## 3. Request sequence

```mermaid
sequenceDiagram
  participant Page as IdentityReviewQueue
  participant Auth as Auth Store
  participant API as identityReviewApi
  participant Client as shared adminApi
  participant BE as Backend IDR-001
  Page->>Auth: Verify current session and verification.review
  Page->>API: list(status, role?, cursor?, limit, signal)
  API->>API: Validate query with Zod
  API->>Client: GET identity-reviews
  Client->>BE: GET /v1/internal/identity-reviews + Bearer token
  BE-->>Client: { data, meta }
  Client-->>API: Raw response body
  API->>API: Validate envelope and item fields
  API-->>Page: Masked items and nextCursor
  Page->>Auth: Recheck same authorized session before applying
  Page-->>Page: Render only if request ID and query still match
```

## 4. Actual components and how they communicate

| Source | Function/component | Responsibility and concept |
|---|---|---|
| `src/routes/admin-system/AdminSystem.route.tsx` | `IdentityReviewPage` lazy import | Keeps existing Admin System route guards and loads the shared feature. |
| `src/routes/customer-support/CustomerSupport.route.tsx` | `IdentityReviewPage` lazy import | Reuses the same feature under Staff's existing shell and guards. |
| `src/features/identity-review/IdentityReview.page.tsx` | `IdentityReviewPage`, `IdentityReviewQueue` | Reads current auth state, keys volatile UI state to the authorized user/session, owns filters/cursor/refresh state and composes shared Admin components. |
| `src/features/identity-review/identity-review.api.ts` | `createIdentityReviewApi`, `identityReviewApi.list` | Validates request query and response boundary, then calls only the shared `adminApi`. |
| `src/features/identity-review/identity-review.pagination.ts` | cursor history and current-request helpers | Preserves cursors as opaque values and rejects stale, aborted or different-session results. |
| `src/api/admin/adminApi.config.ts` | `adminApi.request` | Reuses the existing configured token provider, authorization gate and session abort signal. |
| `src/api/admin/adminApiClient.ts` | `AdminApiClient.request` | Owns the shared HTTP transport, safe path rules, timeout/cancellation and normalized errors. |
| `src/components/admin/AdminDataTable.tsx` | `AdminDataTable`, `AdminTableToolbar` | Uses installed TanStack Table-backed shared table and accessible toolbar. |
| `src/components/admin/AdminAsyncState.tsx` | `AdminAsyncState` | Provides safe loading/empty/error/forbidden display and sanitized trace ID. |
| `src/components/admin/AdminDialog.tsx` | `AdminDialog` | Reuses Radix dialog semantics and the Admin portal theme scope. |
| `src/components/admin/AdminFilterBar.tsx` | `AdminSelectFilter` | Associates labels and shared Admin Select controls with role and page size. |
| `src/components/admin/admin-formatters.ts` | `formatAdminDateTime` | Formats ISO timestamps in the existing Ho Chi Minh timezone. Masked date of birth is not parsed. |

### Query and response boundary example

From `src/features/identity-review/identity-review.api.ts`:

```ts
const query = identityReviewParamsSchema.parse(params);
const response: unknown = await client.request("GET", "identity-reviews", { params: query, signal });
const parsed = identityReviewListSchema.safeParse(response);
if (!parsed.success) {
  throw new AdminApiError("The server returned an invalid response.", "invalid-response");
}
return parsed.data.data;
```

The query is checked before dispatch. Successful bodies begin as `unknown`; only a complete valid envelope becomes typed data. Zod's internal issue list and response body are not displayed. This is runtime validation at an external trust boundary, not just a TypeScript annotation.

### Cursor and stale result example

From `src/features/identity-review/identity-review.pagination.ts`:

```ts
if (!nextCursor || history.includes(nextCursor)) return history;
return [...history, nextCursor];
```

The UI never decodes or manufactures a cursor. The page combines this with `AbortController`, a monotonically increasing request ID, exact query-key matching and a current user/session capability check. This prevents an old request from replacing a newer filter or session result.

## 5. How configuration and token boundaries work

The feature does not read environment values, local storage, Supabase, or a token directly. It calls `adminApi`. `src/api/admin/adminApi.config.ts` checks whether a request is allowed under the current verified authorization state, combines the request signal with the current session signal, and delegates to `createAdminApiClient`. The client obtains its bearer token through the configured token-provider function. The Backend is still the final permission authority.

This separation keeps feature code independent of token storage and prevents a queue API from bypassing the established auth boundary.

## 6. Error handling, timeout and cancellation

`AdminApiClient` uses the repository's configured timeout and maps network, timeout, cancellation, 401, 403, 429, 5xx and validation responses into `AdminApiError`. `AdminAsyncState` chooses user-safe Vietnamese text and may show a trace ID. It does not render raw Backend bodies.

The feature aborts an obsolete request when filters, cursor, refresh version, route mount or auth scope changes. A canceled request is ignored. A 400/422 response for a cursor request resets the cursor stack once and reloads page one; it does not loop. No automatic mutation retry exists because this feature performs no mutations.

## 7. Reused code and engineering principles

- Reused the shared authenticated API transport, auth store, route guards, Admin table, toolbar, Select, Tabs, Badge, async state, skeleton, date formatter and Radix dialog.
- Applied separation of concerns without adding a new client, query library or universal data abstraction.
- Used least privilege and defense in depth: existing route guards remain, feature fetch requires a current `verification.review`, and Backend authorization remains authoritative.
- Used data minimization: the UI receives and displays masked values only. Selection stores the row identifier, then derives dialog content from the currently visible page.
- Used ephemeral state: queue/filter/detail data are not persisted. A scope-keyed queue remount discards old session state.
- Avoided fabricating totals, sorting, search, profile names or reviewer display names.

## 8. Adding a future API-backed feature (illustrative steps)

1. Read the current owning PRD, API contract and Backend DTO/source; note which evidence is contract, source or runtime.
2. Confirm the route's role/capability guard and resource scope. Do not derive permissions from a role label.
3. Add only the feature DTO/schema and a small service around the existing `adminApi`; validate inputs and `unknown` response data.
4. In the page, model loading, success, empty, error and refresh states. Abort on unmount/query/session change and reject stale results.
5. Reuse shared Admin components and keep personal/financial information out of logs and persistent storage.
6. Add synthetic tests for valid/malformed contracts, query bounds, errors, cancellation, stale responses, permissions and user-visible transitions.
7. Run the full supported build/test/lint checks and label runtime/browser verification accurately.

## 9. Common mistakes to avoid

- Calling `fetch`, making a second Axios instance, or retrieving a token in the feature.
- Treating a `200` response as typed or silently converting malformed data to an empty list.
- Decoding a cursor or inventing total pages.
- Displaying raw response diagnostics or logging identity fields.
- Persisting identity queue data in local/session storage or a persisted store.
- Treating a hidden menu item as Backend authorization.
- Adding search/sort/reveal/decision UI without an approved contract and task.
- Treating a successful build as proof the deployed endpoint is reachable.

## 10. Debugging checklist

1. Reproduce with a safe authorized test account and test record only.
2. Confirm current user/session capability and route before investigating the API.
3. Check request method/path/query without printing token or identity body.
4. Inspect sanitized `AdminApiError` kind/status/trace ID; do not dump `responseData`.
5. Confirm the Zod schema against the exact contract/DTO and distinguish malformed success from HTTP errors.
6. Check whether the request signal was aborted or a newer query/session replaced it.
7. Make a minimal fix, add a deterministic regression test, and rerun focused plus full checks.
8. Keep live Backend and browser verification as separate evidence.

## 11. Exercises

1. Explain why `response` is typed `unknown` before Zod validation.
2. Trace how a cursor returned by Backend reaches the next GET request without being interpreted.
3. Explain why the shared route guard and feature-level current capability check both exist.
4. Describe how a session change prevents the old request and selected dialog from displaying.
5. Add a test for a malformed `meta.generatedAt` value without exposing the raw response.

## 12. Suggested answers

1. TypeScript types disappear at runtime. Network JSON is untrusted; Zod verifies actual fields and formats before the UI uses them.
2. `nextCursor` is stored in an in-memory history array and copied unchanged into the next query's optional `cursor` parameter.
3. The route guard protects navigation and avoids mounting the page for known-denied users; the feature checks again immediately before fetching/applying results. Backend authorization is the final control.
4. The queue component key includes user, auth subject and session ID. A changed/invalid scope unmounts it and aborts the effect; the response also must match the active request and current scope.
5. Return an envelope with invalid `meta.generatedAt` from a fake client, assert `api.list` rejects with `AdminApiError.kind === "invalid-response"`, and assert the safe error message contains no response data.

## 13. Implemented, illustrative and unavailable

- **Implemented:** IDR-001 GET service, Zod request/response validation, shared guarded page, filters, cursor navigation, masked detail, cancellation/stale guards and deterministic tests.
- **Illustrative:** the integration walkthrough and exercise #5 describe how to extend tests; no such future feature is implied.
- **Unavailable/unverified:** deployed API response, live grants, actual test-queue records, visual browser verification, IDR-002 reveal, IDR-003 decision, and whole-catalog API reconciliation.

## R1 implementation update

R1 supersedes the R0 retry, cursor-error and mask-validation notes above.

### Defensive masking validation

In `src/features/identity-review/identity-review.api.ts`, `identityReviewItemSchema` validates each returned item before it can reach the page:

```ts
maskedIdNumber: z.string().refine((value) => {
  const digits = value.match(/\d/g) ?? [];
  const maskedPrefix = value.slice(0, -3);
  return digits.length === 3 && /\d{3}$/.test(value) && maskedPrefix.trim().length > 0 && !/\d/.test(maskedPrefix);
}),
```

The Backend OpenAPI rule supports this check: only the final three CCCD digits are visible. The DOB schema accepts a single four-digit numeric group and no other numeric day/month groups, matching the documented hidden day/month and visible year. The name fields must be nonempty, but the Backend does not specify their exact mask syntax; the Frontend intentionally does not impose one. Any failure returns the existing generic `invalid-response`, without body values or Zod details. Tests use synthetic strings only.

### Request lifecycle and query state

`src/features/identity-review/identity-review.pagination.ts` now contains `createIdentityReviewRequestLifecycle()`. The queue uses its `begin(scope)` lease for each query attempt. Starting another query aborts the old signal; a response can be applied only while its lease is current for the same verified session scope. This helper is the smallest testable unit for cancellation and out-of-order completion in the existing Node-only harness; it is not a React component test.

The page keys errors by query and attempt version. Pressing retry creates a new version, so an old error no longer matches and the existing table can show refreshing feedback. Filters remain mounted while the content area shows loading, error or rows. A cursor validation failure uses neutral wording because the inspected Backend contract defines no cursor-expired error code; “Về trang đầu” is an explicit user action.

The selected detail state includes the query and attempt that produced it. `getSelectedIdentityReview` derives the actual data from the current page, so changing filters, retrying, paging or receiving a page without the selected row cannot display stale detail. No identity item is copied into a separate dialog record.

### Auth regression correction

The exact same-account session replacement test at `src/stores/auth.store.test.mjs` now waits for observable context-call and Auth Store transitions. The production store handles `TOKEN_REFRESHED` synchronously by rotating request scope and setting `verifying-session`, then schedules context verification with a zero-delay timer. The old test used `setImmediate` as if it guaranteed that timer had completed; it did not. The revised test asserts the old signal is aborted, capabilities and protected API access are denied during verification, the old result cannot restore authorization, and only the replacement context can authenticate. No Auth production code changed.

R1 test evidence: exact Auth test 5/5 independent runs; Auth 32/32; focused IDR 14/14; serialized and normal repository suites 107/107 each. Build and changed-file lint pass. Full lint retains 11 pre-existing issues under `src/admin/**`; npm audit could not reach the registry because DNS resolution failed. Browser, deployed API, and live identity data remain unverified.
