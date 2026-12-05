# Phase 10 — Payables, Payout Batches, and Financial Period Reads

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P10`  
**State:** `REVIEW_REQUIRED`  
**Scope:** Finance read integrations backed by registered Backend routes. No financial command was added or sent.

## Backend baseline and evidence

The inspected Backend source is the extracted snapshot at `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`. It has no `.git` metadata; the exact archive identity and commit provenance cannot be independently established. The official endpoint contract inspected was `docs/API-CONTRACT_v2.md` in that snapshot. Route registration proves source presence only; deployed availability, dependency health, and runtime response behavior were not checked.

Source evidence:

- `src/JobFreeAdmin.Api/Endpoints/Finance/FinanceEndpoints.cs`: FIN-005, FIN-013, and FIN-019 register GET routes, validation filters, and endpoint capabilities.
- `src/JobFreeAdmin.Api/Endpoints/Finance/FinanceDetailEndpoints.cs`: FIN-006, FIN-014, FIN-020, FIN-036, and FIN-038 register detail/check GET routes.
- `src/JobFreeAdmin.Application/Dtos/FinanceDtos/PayablesDtos/`, `PayoutBatchesDtos/`, `PeriodsDtos/`, and `PeriodChecksDtos/`: request and response DTO shapes.
- `src/JobFreeAdmin.Application/Constants/FinanceValues.cs` and `JobValues.cs`: allowed payout, period, run, funds, and identity-match values.
- `src/JobFreeAdmin.Application/Mappers/FinanceMappers/FinanceRunMapper.cs` and `PeriodCheckService.cs`: check-run fields, state validation, and not-found behavior.

The eight registered GET APIs are integrated into the Admin System Finance UI. The five command endpoints below are contract-defined but absent from the inspected snapshot; no corresponding mutation service or control is exposed.

| API | Route | Capability enforced by inspected Backend | Frontend status |
| --- | --- | --- | --- |
| FIN-005 | `GET /v1/internal/payables` | `payout.execute` | Connected to Payables list/filter/page |
| FIN-006 | `GET /v1/internal/payables/{payableId}` | `payout.execute` | Connected to masked detail |
| FIN-013 | `GET /v1/internal/payout-batches` | `payout.execute` | Connected to batch list/filter/page |
| FIN-014 | `GET /v1/internal/payout-batches/{payoutBatchId}` | `payout.execute` | Connected to batch detail |
| FIN-019 | `GET /v1/internal/periods` | `payment.reconcile` OR `settlement.deterministic.execute` | Connected to period list/filter/page |
| FIN-020 | `GET /v1/internal/periods/{periodId}` | `payment.reconcile` OR `settlement.deterministic.execute` | Connected to period detail |
| FIN-036 | `GET /v1/internal/periods/{periodId}/checks` | `payment.reconcile` OR `settlement.deterministic.execute` | Connected to latest-check panel |
| FIN-038 | `GET /v1/internal/periods/{periodId}/check-runs/{checksRunId}` | `payment.reconcile` OR `settlement.deterministic.execute` | Connected to explicit detail/refresh action using Backend-provided run ID |
| FIN-030 | `POST /v1/internal/payout-batches` | Contract-defined | `BLOCKED_BACKEND_ROUTE_MISSING` |
| FIN-031 | `POST /v1/internal/payout-batches/{payoutBatchId}/submissions` | Contract-defined | `BLOCKED_BACKEND_ROUTE_MISSING` |
| FIN-041 | `POST /v1/internal/payout-batches/{payoutBatchId}/commands` | Contract-defined | `BLOCKED_BACKEND_ROUTE_MISSING` |
| FIN-037 | `POST /v1/internal/periods/{periodId}/check-runs` | Contract-defined | `BLOCKED_BACKEND_ROUTE_MISSING` |
| FIN-039 | `POST /v1/internal/periods/{periodId}/commands` | Contract-defined | `BLOCKED_BACKEND_ROUTE_MISSING` |

## Frontend implementation

The canonical page remains `/admin-system/finance`. The `tab` query selects the active module and survives refresh/history navigation. Tabs are grouped under **Giao dịch**, **Xử lý chi trả**, and **Kiểm soát tài chính**; only authorized tabs render, and only the active lazy module mounts. The existing single Finance sidebar entry remains permission-filtered. The Admin System route guard and menu visibility include `settlement.deterministic.execute` for period-read users; feature use cases re-check the current AUTH-002-derived capability before each request.

New tab URLs:

- `/admin-system/finance?tab=payables`
- `/admin-system/finance?tab=payout-batches`
- `/admin-system/finance?tab=periods`

API calls continue through the existing `adminApi` transport in `src/services/admin/finance-read.service.ts`; response/query schemas live in `src/api/admin/contracts/finance.schema.ts`. Module use cases and the existing `FinanceResourceListPage` reuse current request cancellation, pagination, loading/error/retry, detail, and authorization-generation handling.

The Payables surface renders `legalNameMasked`, masked bank fields, and Backend-provided state. It does not render the worker identity display name. Payout totals use the shared Money DTO formatter; frontend code does not calculate totals. Period detail loads latest checks through FIN-036, and FIN-038 uses the exact run ID returned by FIN-036. Check-run refresh is user-triggered; no polling or check-run command is implemented. A 404 from FIN-036 after a period detail has loaded is shown as no available check result, consistent with the inspected service returning not-found when the period or run is absent. Other errors remain distinct.

All five missing command routes remain disabled at the source/UI level: FIN-030, FIN-031, FIN-041, FIN-037, and FIN-039. This phase does not create a batch, send a payout, run checks, prepare/close/reopen a period, or perform any other financial mutation.

## Validation and limitations

- `npm run build`: **PASS** (TypeScript, Landing Vite build, and Admin Vite build). Vite reported the existing bundle-size advisory for a chunk over 500 kB.
- `npx eslint src/api/admin/contracts/finance.schema.ts src/services/admin/finance-read.service.ts src/pages/admin-system/finance src/layouts/internal/AdminSystem.menu.ts src/routes/admin-system/AdminSystem.route.tsx`: **PASS**.
- `npm run lint`: **FAIL** with 11 existing errors in seven unchanged `src/admin/**` files. No Phase 10 file appeared in the reported failures; legacy errors were not changed.
- `git diff --check`: **PASS**. Git emitted line-ending advisories for existing repository files; no whitespace errors were reported.
- CSV structure check: both API registries parse with 185 rows each and contain all 13 Phase 10 IDs once, with consistent column counts.
- Automated tests: `NOT_RUN` as explicitly instructed.
- Live API, CORS, deployed authorization, browser interaction, and runtime data: `NOT_RUN`.
- Backend source provenance: limited to the accessible extracted folder; no `.git` metadata.

No Backend, database, Public, authentication-foundation, or dependency changes were made. Phase 11 is not started.
