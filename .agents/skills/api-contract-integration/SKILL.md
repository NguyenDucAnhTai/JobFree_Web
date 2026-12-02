---
name: api-contract-integration
description: >
  Analyze, implement, verify and review JobFree Frontend API integrations
  using approved API contracts and existing HTTP infrastructure. Apply to
  endpoints, DTOs, services, server state, authentication integration, error
  handling, concurrency, idempotency, API testing and Backend/Frontend
  contract alignment.
---

# JobFree API Contract Integration

## 1. Purpose and Activation

Use this skill when reading/reviewing API contracts, connecting Frontend features to APIs, changing services/DTOs/auth integration, implementing query/command behavior, aligning Backend and Frontend, testing API integrations, or replacing explicitly identified mock data.

Use Ponytail alongside it when available; use `admin-ui-design` for Admin UI integration when that skill is available and activated. Use Design Taste only if the task independently includes applicable Public UI work. Do not use this skill to redesign unrelated screens or implement Backend changes.

Plugin installation, skill discovery, and activation are distinct. Do not claim the skill was activated merely because this file exists.

## 2. Source of Truth

Start with `docs/README.md` and `docs/prd-reference/JobFree_Documentation_Index.md`. Read the owning Admin PRD and relevant UI contract for the feature, then consult:

- `docs/prd-reference/supporting/JobFree_Canonical_Data_Model_Conflict_Resolution_v1.1.md` for canonical states, money, privacy, and integrity.
- `docs/prd-reference/supporting/JobFree_API_Contract_v2.0.md` for shared transport and command conventions.
- Export or traceability contracts only when the endpoint/workflow needs them.

Follow the index's authority chain: canonical invariants, owning product PRD, traceability and API/UI contracts, then implementation. Supporting API details cannot redefine a product rule. Do not implement from retired documents. Report contradictions and leave policy decisions with their owner.

At the current repository baseline, `JobFree_API_Contract_v2.0.md` exists both at `docs/prd-reference/` and under `supporting/`; the copies have matching text. The documentation index and Admin PRDs reference the supporting copy. Treat that as the active starting reference, and recheck the index if documents change. Both copies label the contract Draft, Iteration 1 foundation pending independent review; endpoint-specific Admin Data/System and export detail remains incomplete. A documented convention is not proof that a specific endpoint is implementation-ready.

Search for same-purpose contracts such as `API-CONTRACT.md`. If several exist, compare version, owner, index references, approval status, scope, and content; do not select solely by modification date. Do not redefine canonical business rules.

## 3. API Readiness Assessment

Use these evidence labels as independent dimensions, not an application enum or a required linear lifecycle:

- `CONTRACT_ONLY`: documented contract exists; implementation is unverified.
- `IMPLEMENTATION_VERIFIED`: relevant Backend implementation was inspected or otherwise evidenced.
- `RUNTIME_VERIFIED`: a real request succeeded or returned the expected contract behavior in a named environment.
- `FE_INTEGRATED`: the owning Frontend feature calls and maps the endpoint.
- `E2E_VERIFIED`: an authorized end-to-end workflow was exercised.
- `MOCK_ONLY`: verification used fixtures/mock transport, not a live Backend.
- `CONTRACT_BLOCKED`, `RUNTIME_BLOCKED`, or `UNVERIFIED`: state the relevant missing evidence or blocker.

For a meaningful endpoint review, record the owner/screen, contract/version, method/path, request/response, auth/permission/scope, errors, query semantics, version/idempotency needs, implementation/runtime evidence, Frontend status, and remaining gaps. Scale the record to task size. Types or documentation alone never prove runtime readiness.

## 4. Current vs Target API Architecture

Inspect actual callers and exports before changing transport. Current shared transport is `src/api/axios.config.ts` plus `src/api/httpClient.api.ts`; the client exposes generic typed `get`, `post`, `put`, `patch`, and `delete` methods, returns `response.data`, uses `ENV.API_URL`, includes credentials, and currently passes errors through. These TypeScript generics do not validate response data at runtime.

The current role-routed Admin feature directories have no endpoint service/query implementation or API callers. The shared auth store initializes with a null user and does not call a session endpoint. Do not infer real session behavior from the route guard or role model.

The separate legacy `src/admin/services/apiClient.ts` uses Fetch and `/v1/internal`, reads a bearer token from local storage, generates an idempotency key on each mutating call when absent, and its `mockFallback` option only logs then rethrows. This is separate legacy behavior, not the documented v2 contract and not automatically an approved pattern for current Admin features. Inspect callers and authorization before any reuse or migration.

The target contract describes `/api/v2`, controlled server/RPC/Edge Function boundaries, and typed read/command services. The current generic client does not prove those endpoint contracts or server capabilities are implemented. Keep transport mechanics in `src/api/`, endpoint behavior in owning feature services, DTO mapping at appropriate boundaries, and UI independent from transport details. Do not create a second generic HTTP client without approved architectural need.

## 5. Contract Analysis

Before implementation, verify from the owning approved endpoint contract:

- Base URL/API version, method, exact path, and supported environment configuration.
- Path/query/header parameters and request body.
- Response shape, required/optional/nullable fields, and canonical enums.
- Timestamp/timezone and money representation.
- Pagination, sorting, filtering, search, and freshness metadata.
- Authentication, permission, scope, errors, side effects, and state transitions.
- Expected version, idempotency, audit/correlation, and retry rules.

Distinguish examples from guaranteed schema. Do not invent missing details or silently reconcile incompatible contracts. If an endpoint is only reserved in an inventory skeleton, treat its detailed contract as incomplete.

The API Contract v2.0 is currently a draft. Its global conventions do not prove an endpoint is finalized, deployed, or runtime-verified. Apply only endpoint-supported requirements and preserve the authority order in the documentation index and canonical model; label unresolved endpoint details as gaps.

## 6. Backend/Frontend Alignment

For a material ambiguous or incomplete contract, provide a concise issue record with issue ID, endpoint/feature, contract and implementation evidence, the problem and Frontend impact, a proposed resolution, decision owner, and blocking/non-blocking status. Mark proposals as proposals, not approvals.

Keep unsupported functionality explicitly blocked/unavailable. Do not create speculative endpoints, fake production responses, or temporary business rules that look real.

## 7. HTTP Transport and Service Ownership

Reuse `src/api/axios.config.ts`, `src/api/httpClient.api.ts`, and `src/api/http.types.ts` after checking their current behavior and callers. Keep environment URLs in approved config; never hardcode a developer or production URL in feature code.

Do not add another Axios/Fetch wrapper or install transport/query libraries automatically. Check `package.json`; target standards are not installed merely because a document names them. Preserve distinct API error behavior until a contract-backed mapping is implemented. Do not make API modules import React components.

Preserve each contract-defined success envelope and its semantics: `data`, `meta`, list `page`, opaque `next_cursor`/`has_more`/`page_size`, and applicable `request_id`, `correlation_id`, `generated_at`, `computed_at`, `source_watermark`, `freshness`, `metric_version`, and `partial_sources`. Preserve HTTP status, `X-Request-ID`, `X-Correlation-ID`, `Retry-After`, and supported cache headers where applicable; do not flatten a response to a bare array or discard metadata. Distinguish `200` synchronous success, `201` creation, `202` persisted asynchronous acceptance, and `204` success without a body. A draft global envelope does not make an incomplete endpoint contract complete.

Inspect transport code and callers before changing it. The currently inspected `httpClient` returns only `response.data` and the shared response types omit the documented `meta`/`page` envelope; if that remains true for an integration, report the lost status/header/metadata as an integration gap and recommend the smallest authorized future correction. Do not modify the transport without scope authorization.

## 8. DTOs and Runtime Validation

Use TypeScript DTOs grounded in approved contracts; reuse existing types only when semantics match. Do not use `any` to silence errors or duplicate canonical enums between features.

Keep transport DTO, domain representation, and UI model distinct only when a real boundary requires it; avoid identity-only mapping layers. Type annotations/generics do not validate JSON at runtime. Use an existing validator at trust boundaries when warranted and authorized; never coerce malformed/missing data into plausible business values. Preserve missing, `null`, zero, and unknown meanings.

For money, preserve `MoneyDTO.amount` as a signed base-10 integer string and `currency` as explicit `VND` under the current documented contract. Never use floating-point arithmetic, `parseFloat`, `Number`, or unsafe integer conversion for canonical money. Preserve exactness through transport, validation, mapping, and display; use exact integer handling only when arithmetic is required and authorized. Enforce non-negative amounts or allow signed corrections only as the owning canonical/domain contract specifies; never coerce malformed money to zero or redefine business formulas.

## 9. Authentication and Authorization

Inspect the real session/token flow before changing it. Follow approved policy; never invent token storage, refresh endpoints, role/permission names, MFA behavior, or session lifetime. Do not expose tokens in URLs, logs, screenshots, or reports.

Map unauthenticated and forbidden responses as contracted; avoid refresh loops or repeated failed requests. Implement refresh only when the contract supports it. Do not retry unsafe mutations after refresh unless explicitly permitted by the command contract. Frontend route guards/hidden controls are not server authorization; server grants and RLS remain authoritative.

On logout, session expiry/invalidation, identity or scope change, or permission loss, clear or invalidate affected protected state/cache and cancel or isolate in-flight protected requests where supported. Prevent a response from a prior identity/session from updating the current state. Follow the actual security boundary and retention policy; do not assume TanStack Query is installed or invent refresh/revocation behavior.

## 10. Queries and Server State

Follow current patterns and approved target architecture. Use TanStack Query only if installed and authorized for the implementation scope.

For applicable reads, normalize query parameters; preserve server filter/sort/pagination semantics; use stable query keys if a query library exists; cancel superseded requests where supported; prevent stale responses overwriting newer results; and preserve source freshness metadata separately from cache age. Scope cached sensitive data to identity/permissions and tenant/facility only when defined by the contract. Do not invent tenant concepts or mistake filtering one loaded page for server-wide search.

Treat cursors as opaque and bound to the contracted endpoint, actor scope, filter, and sort. Do not reuse one after those inputs change; follow the endpoint contract's validation/conflict response.

## 11. Commands and Mutations

Use explicit domain commands where contracts define transitions; do not replace them with generic CRUD. Preserve request validation, server authorization, required reason/evidence, state/version preconditions, duplicate-submit protection, audit/correlation references, and confirmed server outcome.

Only update/invalidate affected data after the documented success condition. Avoid optimistic updates for high-risk financial, approval, RBAC, verification, period-close, or sensitive configuration actions. A timeout or response loss may leave a command outcome unknown; do not report success or failure without evidence.

## 12. Concurrency and Idempotency

Follow the endpoint contract for `expected_version`, `Idempotency-Key`, correlation IDs, conflict, duplicate request, and unknown results. Generate a key per logical operation when required; reuse the same key only for an authorized retry of the same operation and unchanged payload. Never generate a new key on every transport retry or reuse one for a different/changed command.

On version conflict, preserve user input when possible, reload current server state, and re-evaluate permission/eligibility; require renewed confirmation when material. Never blindly retry `UNKNOWN_RESULT`; follow the documented inquiry/reconciliation path. Do not invent a reconciliation endpoint.

Apply only documented retry classes: bounded exponential backoff for applicable safe-read network/503/429 failures and `Retry-After` when supplied; no unchanged retry for validation, permission, or precondition failures; reload/re-evaluate version conflicts; and repeat an idempotent command only with the same key and canonical request when policy permits. For provider `UNKNOWN`, inquire/poll/reconcile the existing attempt rather than starting another. Retry an export in `FAILED` only through its explicit command when its registry permits it and the documented attempt limit is not exceeded. The current export contract's `attempts < 3` is export-specific; do not generalize it. `202 Accepted` is not final domain success; distinguish request processing, execution, provider confirmation, and canonical aggregate state. Never invent polling endpoints or retry thresholds.

## 13. Error Handling and Recovery

Read the endpoint's actual error contract. Handle applicable `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `STALE_DATA`, `DUPLICATE_REQUEST`, `PROVIDER_UNAVAILABLE`, `UNKNOWN_RESULT`, `RATE_LIMITED`, and `EXPORT_EXPIRED` codes without assuming each endpoint uses every code.

Distinguish transport/network failure, timeout, cancellation, response validation failure, business rejection, and unknown mutation outcome. Preserve safe server codes/correlation references; map field errors to controls; do not expose raw sensitive payloads or convert errors into successful empty data. Retry only under documented policy.

## 14. Mock and Demo Boundaries

Never silently fall back to mock data. Fixtures/mocks are allowed only in an approved demo/test scope and must be identified as such. If Backend is unavailable, report the limitation and render an explicit unavailable/blocked state; do not present a mock as production data or authentication.

Mock-based tests are `MOCK_ONLY`; they do not prove `RUNTIME_VERIFIED` or Backend `E2E_VERIFIED`.

## 15. Financial and Sensitive Operations

Follow canonical invariants and owning PRDs. Preserve the approved integer money representation and never calculate canonical financial outcomes using floating-point UI arithmetic. Keep approval, execution, provider confirmation, fund release, payout, refund, and ledger effect distinct.

Do not expose raw provider/bank data, secrets, or unrestricted PII. Preserve maker-checker, expected-version, idempotency, reason/evidence, audit, and freshness guards where the contract requires them. Do not invent approval thresholds or transitions. Do not execute live financial commands for testing without explicit authorization and a suitable controlled environment.

## 16. API Testing and Postman CLI

Verify Postman CLI availability in the current environment before claiming it can run; historical availability is not current availability. Do not install it automatically. Prefer approved existing collections/environments and test infrastructure. Never print credentials, tokens, secrets, or sensitive response bodies.

Before any real request, establish target environment, explicit user authorization, auth context, method, possible side effects, data sensitivity, and cleanup needs. Prefer authorized read-only checks, but do not assume every GET is harmless. Mutating tests require explicit authorization and a suitable test environment. No live requests are needed for ordinary skill authoring.

Label evidence as static contract review, unit test, mock integration, live API check, or end-to-end workflow. Report only evidence actually collected.

## 17. Implementation Workflow

1. Identify owning feature and authorized scope.
2. Read relevant approved contract sections and report readiness/gaps.
3. Inspect transport, actual callers, DTOs, auth flow, and installed libraries.
4. Agree unresolved contract issues with the decision owner before implementing dependent behavior.
5. Make the smallest complete authorized integration; preserve existing semantics.
6. Verify relevant success and failure paths without unauthorized live mutations.
7. Report evidence, mocks, gaps, and remaining risks.

Do not require a repository-wide audit for a small API change.

## 18. Verification Checklist

Mark applicable items `PASS`, `FAIL`, `NOT_RUN`, `NOT_APPLICABLE`, or `BLOCKED`:

- Correct contract source/version, method/path, DTOs, and endpoint readiness evidence.
- Existing transport/service ownership reused; no environment URL hardcoding.
- Runtime validation at justified trust boundaries; null/missing/zero preserved.
- Auth, permission, scope, and sensitive data follow server contract.
- Query/pagination/freshness and error semantics preserved.
- Commands require server confirmation, correct version/idempotency, and safe retry.
- Mock/live evidence labeled accurately; Postman/live actions authorized.
- Relevant build, lint, and tests; Git scope and user changes preserved.

Map endpoint-applicable acceptance criteria to actual checks for request method/path/headers/body, response envelope/metadata, malformed DTOs, money precision, cursor and scope changes, cancellation/stale responses, auth/permission/validation failures, conflicts, duplicates/idempotency, unknown results, async acceptance/completion, and applicable no-body responses. Report unavailable verification; static review and mocks do not prove runtime success.

Do not require irrelevant checks for a trivial task or claim checks that were not run.

## 19. Completion Report

Report affected feature/endpoints, contract source/version/status, files changed, readiness dimensions, Backend/runtime evidence and environment, mock usage, contract gaps, verification results, blockers, and remaining risks. Keep detail proportional to the task.

## 20. Out of Scope

This skill does not authorize Backend changes, new business rules/contracts, live requests or mutations, dependency installation, auth-policy invention, permission escalation, or unrelated UI redesign. Obtain the required task scope and approvals; follow the owning project authority.
