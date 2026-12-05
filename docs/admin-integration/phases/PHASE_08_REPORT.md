# Phase 08 — Service Catalog and Business Policies

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P08`  
**Revision:** R0  
**State:** REVIEW_REQUIRED  
**Baseline:** `5e3ded8777bf66ae6eda79c0c46f9f6100a9b731` (`feat/admin-finance-transaction`)  
**Backend evidence:** extracted `jobfree-admin-develop` snapshot; archive metadata identifies `08983f558bbcf925feaa02e33719ea1cf93d7fc7`; the extracted folder has no `.git` metadata, so its current HEAD cannot be independently verified.

## Scope and routes

- Service categories: `/admin-system/catalog/services`.
- Business policies: `/admin-system/business-policies?tab=priority-tiers` and `?tab=cancellation-policies`.
- The business-policy page validates the query value and mounts only the selected module. The route is protected by the existing Admin System role guard and either `catalog_pricing_priority.manage` or `operations.dashboard.read`; write controls additionally require `catalog_pricing_priority.manage` from the current AUTH-002 context.
- The independent legacy `src/admin/` application was inspected and left unchanged. Its service-category screen is not the current role-routed Admin System implementation.

## Backend evidence and API coverage

The official contract is the extracted Backend `docs/API-CONTRACT_v2.md`. Registration evidence is in `src/JobFreeAdmin.Api/Program.cs` and the Catalog endpoint extensions. Route registration and service implementations were inspected; deployed availability was not queried.

| API IDs | Method/path family | Backend evidence | Capability | Frontend location | Status |
|---|---|---|---|---|---|
| CAT-001, 002 | GET `/v1/internal/services[/{serviceId}]` | `Endpoints/Catalog/ServiceEndpoints.cs`; `Services/CatalogServices/ServiceReadService.cs` | `catalog_pricing_priority.manage` OR `operations.dashboard.read` | `/admin-system/catalog/services`; `service-category.service.ts` | UI_CONNECTED |
| CAT-003 | POST `/v1/internal/services` | `Endpoints/Catalog/ServiceWriteEndpoints.cs`; `Services/CatalogServices/ServiceWriteService.cs` | `catalog_pricing_priority.manage` | Service draft form | UI_CONNECTED |
| CAT-004, 005 | POST service `/commands`, `/impact-previews` | `Endpoints/Catalog/VersionLifecycleEndpoints.cs` registration; `Services/CatalogServices/VersionLifecycleService.cs` | `catalog_pricing_priority.manage` | Service version lifecycle controls | UI_CONNECTED |
| CAT-026, 027 | GET service `/versions[/{versionId}]` | `ServiceEndpoints.cs`; service read layer | `catalog_pricing_priority.manage` OR `operations.dashboard.read` | Service history and version detail | UI_CONNECTED |
| CAT-028 | POST service `/versions` | `ServiceWriteEndpoints.cs`; `ServiceWriteService.cs` | `catalog_pricing_priority.manage` | Next-version form | UI_CONNECTED |
| CAT-011, 012 | GET `/v1/internal/priority-tiers[/{priorityTierId}]` | `PriorityTierEndpoints.cs`; `PriorityTierReadService.cs` | `catalog_pricing_priority.manage` OR `operations.dashboard.read` | Business Policies → Priority Tiers | UI_CONNECTED |
| CAT-013 | POST `/v1/internal/priority-tiers` | `PriorityTierWriteEndpoints.cs`; `PriorityTierWriteService.cs` | `catalog_pricing_priority.manage` | Draft form | UI_CONNECTED |
| CAT-014, 015 | POST priority-tier `/commands`, `/impact-previews` | `VersionLifecycleEndpoints.cs`; `VersionLifecycleService.cs` | `catalog_pricing_priority.manage` | Lifecycle/preview controls; ACTIVATE is blocked by D-23 | PARTIALLY_CONNECTED |
| CAT-030 | POST priority-tier `/versions` | `PriorityTierWriteEndpoints.cs`; `PriorityTierWriteService.cs` | `catalog_pricing_priority.manage` | Next-version form | UI_CONNECTED |
| CAT-035, 036 | GET priority-tier `/versions[/{versionId}]` | `PriorityTierEndpoints.cs`; priority-tier read layer | `catalog_pricing_priority.manage` OR `operations.dashboard.read` | History and version detail | UI_CONNECTED |
| CAT-016, 017 | GET `/v1/internal/cancellation-policies[/{cancellationPolicyId}]` | `CancellationPolicyEndpoints.cs`; `CancellationPolicyReadService.cs` | `catalog_pricing_priority.manage` OR `operations.dashboard.read` | Business Policies → Cancellation Policies | UI_CONNECTED |
| CAT-018 | POST `/v1/internal/cancellation-policies` | `CancellationPolicyWriteEndpoints.cs`; `CancellationPolicyWriteService.cs` | `catalog_pricing_priority.manage` | Draft form | UI_CONNECTED |
| CAT-019, 020 | POST cancellation-policy `/commands`, `/impact-previews` | `VersionLifecycleEndpoints.cs`; `VersionLifecycleService.cs` | `catalog_pricing_priority.manage` | Lifecycle/preview controls; ACTIVATE is blocked by D-23 | PARTIALLY_CONNECTED |
| CAT-031 | POST cancellation-policy `/versions` | `CancellationPolicyWriteEndpoints.cs`; `CancellationPolicyWriteService.cs` | `catalog_pricing_priority.manage` | Next-version form | UI_CONNECTED |
| CAT-037, 038 | GET cancellation-policy `/versions[/{versionId}]` | `CancellationPolicyEndpoints.cs`; cancellation read layer | `catalog_pricing_priority.manage` OR `operations.dashboard.read` | History and version detail | UI_CONNECTED |

All 24 in-scope IDs have a source-level service and corresponding UI call site. `CONNECTED` in the inventories means source-level integration only; runtime remains `NOT_TESTED`. CAT-014 and CAT-019 are partial because activation must remain unavailable until the D-23 approval policy is resolved. No attempt was made to query or mutate a deployed Backend.

The list routes return unpaged arrays in the inspected Backend DTOs. Version histories use cursor envelopes. The UI does not fabricate client pagination. Response envelopes, DTOs, UUID/resource identity, version identity, money strings, `APPLIED` receipts, impact-preview binding and version headers are validated in the shared catalog contract/services.

## Implementation

- `src/api/admin/contracts/catalog.schema.ts`: strict wire DTOs and request validators for the three catalog families.
- `src/services/admin/service-category.service.ts`, `priority-tier.service.ts`, `cancellation-policy.service.ts`: API-ID-labelled operations through the existing Admin API client.
- `src/pages/admin-system/service-categories/ServiceCategories.page.tsx`: searchable/filterable service list, detail, cursor history, create draft and next-version flow.
- `src/pages/admin-system/business-policies/BusinessPolicies.page.tsx`: validated URL tab coordinator; mounts the selected child only.
- `src/pages/admin-system/business-policies/priority-tiers/PriorityTiers.page.tsx` and `cancellation-policies/CancellationPolicies.page.tsx`: list, detail, history, version creation, preview and permitted lifecycle actions.
- `src/pages/admin-system/catalog-shared/`: common table, lifecycle controls, catalog types, date and authorization helpers.
- `src/routes/router.const.ts`, `src/routes/admin-system/AdminSystem.route.tsx`, and `src/layouts/internal/AdminSystem.menu.ts`: guarded route constants, route registration and menu entries.

New configuration versions are created as drafts. Currency amounts remain decimal/integer strings and are not converted to JavaScript numbers. Date-time inputs are interpreted in the contract business timezone, `Asia/Ho_Chi_Minh`. Service versions carry forward the current head's sub-services rather than clearing them. Forms use the existing accessible `AdminFormField` API. Submit handlers use synchronous locks, keep the same idempotency key after an uncertain response, and freeze submitted form values while the response is unresolved. Mutation responses are ignored by the UI after the captured authorization scope/generation becomes stale.

## Limitations and blockers

- Contract decision D-23 leaves approval requirements for financially material configuration activation unresolved. Priority-fee and cancellation-policy activation controls therefore fail closed. Their impact-preview calls remain available to authorized managers.
- There is no verified deployed Backend runtime in this task. CORS, environment API origin, token exchange, actual endpoint status, and live responses remain unverified.
- Unresolved mutation keys and payloads are held only in component memory. A page unload, process restart, or authorization/session replacement can remove the Frontend's reconciliation context. The UI does not persist those payloads to browser storage. Do not treat a reload as proof that a prior command did not apply.
- Detail requests are not all generation/revision-bound across rapid resource switching, and there is no persistent cross-route intent registry. These are review items before production use of consequential lifecycle commands.
- Runtime verification, browser visual/accessibility verification, and automated tests were not run. The task explicitly prohibited automated test creation/execution.

## Scope preservation

Pricing Rules (CAT-006–010, 029, 033–034) and Vouchers (CAT-021–025, 032, 039–040) remain out of scope and unchanged. Public, Authentication foundation, Finance, Payout/Closing, Backend, database and dependencies were not modified. No real Backend mutation, stage, commit, push or merge was performed.

## Validation

- `npm run build`: PASS after the catalog changes (both standard and Admin Vite builds; bundle-size warnings remain).
- `npm run lint`: FAIL with the repository's 11 legacy errors in `src/admin/context/AdminAuthContext.tsx`, `src/admin/modules/analytics/views/PayOSRealtimeView.tsx`, `src/admin/modules/auth/hooks/useAdminLogin.ts`, `src/admin/modules/finance/RefundsWithdrawalsPage.tsx`, `src/admin/modules/finance/WalletsTransactionsPage.tsx`, `src/admin/modules/operations/ManualAssignmentPage.tsx`, and `src/admin/types/common.ts`.
- Targeted ESLint for all Phase 08 source and route files: PASS.
- `git diff --check`: PASS (only Git line-ending normalization warnings).
- CSV structure check: both inventories contain all 24 scoped IDs and zero malformed rows.
- Deployed runtime/API: NOT_TESTED.
