# Phase 08 R2 — Catalog Lifecycle Safety Hotfix

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P08_R2`  
**State:** `REVIEW_REQUIRED`  
**Baseline:** `5e3ded8777bf66ae6eda79c0c46f9f6100a9b731` (`feat/admin-finance-transaction`)  
**Backend evidence:** extracted `jobfree-admin-develop` snapshot; supplied archive metadata `08983f558bbcf925feaa02e33719ea1cf93d7fc7`; the extracted directory has no `.git`, so this is not a verified working-tree HEAD.

## Findings

| Finding | Disposition | Evidence |
|---|---|---|
| CAT-F09 — Preview versus activation | **Resolved** | Priority-tier and cancellation-policy impact preview calls are allowed to authorized managers even while D-23 blocks activation. Preview routes use `catalog_pricing_priority.manage`; inspected `PreviewImpactAsync` has no D-23 check. Activation remains blocked in the shared precondition and command path. |
| CAT-F10 — Pre-dispatch lifecycle fencing | **Resolved** | Confirmation identity is held in a ref. Preflight GETs receive an `AbortSignal`; immediately before dispatch the component checks mounted/request context, current AUTH-002 session/capability and generation, confirmation identity, aggregate and target resource/version identities, expected aggregate version, target state, allowed action, preview binding/expiry and D-23. The effect sets `mounted` during every setup, including StrictMode replay. Dialog dismissal aborts/releases only before dispatch. Post-dispatch responses do not update an unmounted UI; intent completion remains tied to its captured authorization generation. |
| CAT-F11 — Preview abort and uncertain outcome | **Resolved fail-closed** | Backend `PreviewImpactAsync` saves an `ImpactPreviewRecord` in `public.impact_previews`, expiring after five minutes. `.RequireIdempotencyKey()` validates UUID syntax only; `MapLifecycle` does not pass the key to the service, and no durable replay or preview lookup/reconciliation route was found. Any dispatched abort, timeout, network failure, or invalid response therefore leaves the intent unresolved. A validated response resolves it. No automatic retry, new key, browser storage, or activation command was added. |
| CAT-F12 — Shared activation preconditions | **Resolved fail-closed** | `catalogActivationBlocker` is used for confirmation, submit, post-preflight checks and action availability. It checks resource/version/head/effective instant/expiry, authorization, D-23, repriced committed work, affected count and warnings. Backend currently returns `affectedFutureCount: null` and a free-form warning that future-job count is unavailable. Current previews remain visible but cannot pass the activation gate. |

## R1 regression review

- **CAT-F01:** shared write-intent groups and same-key unresolved blocking remain; authorization generation and intent identity fence completion.
- **CAT-F02:** list/detail/history/version reads retain abort and stale-response fencing; lifecycle preflight is now cancellable too.
- **CAT-F03:** aggregate head remains distinct from target version; preflight verifies both identities and state.
- **CAT-F05:** only a validated `APPLIED` receipt with the expected result version resolves a dispatched lifecycle intent; no automatic retry.
- **CAT-F06:** module services/use cases and shared lifecycle controls remain separate.
- **CAT-F07:** service sub-service assignment, cancellation DTO limits, money strings and business-time validation are unchanged.
- **CAT-F08:** debounce, requested-resource detail behavior and retry remain unchanged.

## Sidebar appearance

The current Admin System/Admin Data shell now uses a near-black sidebar, the white JobFree wordmark, white navigation labels, yellow hover/active states, and capability-filtered groups for overview, accounts/verification, operations, catalog/policies, finance and data. Routes and capability filtering are unchanged. Customer Support's separate layout, Public pages and `src/admin/` are untouched.

## R2 changes

- `src/pages/admin-system/catalog-shared/CatalogLifecycleControls.tsx`
- `src/pages/admin-system/catalog-shared/catalog-preview.ts`
- `src/components/admin/AdminDialog.tsx`
- `src/components/admin/AdminShell.tsx`
- `src/components/admin/AdminNavigation.tsx`
- `src/layouts/internal/AdminConsole.layout.tsx`
- `src/layouts/internal/internal-menu.model.ts`
- `src/layouts/internal/AdminSystem.menu.ts`
- `src/layouts/internal/AdminData.menu.ts`
- `src/pages/admin-system/service-categories/ServiceCategories.page.tsx`
- `src/pages/admin-system/business-policies/priority-tiers/PriorityTiers.page.tsx`
- `src/pages/admin-system/business-policies/cancellation-policies/CancellationPolicies.page.tsx`
- `docs/prd-reference/JobFree_Admin_UI_System_Design_shadcn.md`
- `docs/admin-integration/INTEGRATION_PROGRESS.md`
- `docs/admin-integration/BE_FE_ALIGNMENT.md`
- This report.

Phase 08 R0/R1 reports and prior dirty changes are retained. The endpoint inventory remains 24 IDs and coverage status is unchanged. CAT-005/015/020 preview is source-integrated, while activation remains blocked. No Public, Auth foundation, legacy `src/admin/`, Backend, database, dependency, Finance or other business module was changed.

## Validation

- `npm run build`: **PASS** (TypeScript, public Vite build, and Admin Vite build); Vite reports the existing large-chunk advisory.
- `npm run lint`: **FAIL** with 11 errors in seven legacy files under `src/admin/**`; no R2 file appears in the full-lint errors.
- Targeted ESLint on all changed R2 source files: **PASS**.
- `git diff --check`: **PASS**; Git emitted line-ending normalization notices only.
- Automated tests: not run, as instructed.
- Live API, browser, CORS and runtime verification: not run; no live requests or mutations were sent.

## Limitations

- Preview POST persists a Backend record but the route only validates the idempotency key. A dispatched uncertain preview cannot safely be repeated or reconciled by the Frontend.
- Backend does not provide an affected-future-job count or structured warning/blocker fields. Activation remains closed until verified evidence supports safe interpretation.
- Intent registry is in memory. Reload, process exit, logout or authorization replacement can remove Frontend reconciliation context; that does not prove a prior request was not applied.
- D-23 remains unresolved; no activation command was made available for financially material priority/cancellation settings.

**Request:** independent review. Do not proceed to Phase 11.
