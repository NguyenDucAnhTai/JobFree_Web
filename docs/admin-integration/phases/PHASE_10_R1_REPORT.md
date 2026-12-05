# Phase 10 R1 — Read Integration Correctness Fix

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P10_R1`
**State:** `REVIEW_REQUIRED`
**Baseline:** Phase 10 source implementation on `feat/admin-finance-transaction`; the worktree was already dirty. No commit was created.

## Findings

| Finding | Disposition | Evidence |
| --- | --- | --- |
| P10-F01 — resource identity | **RESOLVED** | FIN-006/014/020 now require `data.id` to match the requested ID. FIN-036 requires the returned period ID to match. FIN-038 requires both period and run IDs to match. Mismatches throw `AdminApiError` with `invalid-response`; request signals and the shared API client are preserved. |
| P10-F02 — check freshness | **RESOLVED** | `PeriodChecksPanel` receives period version and input revision. A different input revision or Backend `STALE` marks the result stale. A successful run with matching revision and `FRESH` can be described as current; queued/running/failed and all other freshness values remain distinct or unverified. `periodVersion` is displayed only as an informational difference and is not used to infer freshness. Scope, generation, period and input changes abort or invalidate reads; FIN-038 uses only the run ID returned by FIN-036 and remains user-triggered. |
| P10-F03 — `eligibleOnly` | **RESOLVED** | Backend `PayableItemMapper.ToParams` maps omitted and `false` to `false`; the contract says only `true` filters to eligible records. The UI now offers “Tất cả khoản” and “Đủ điều kiện”; it does not claim `false` means ineligible or filter pages locally. |
| P10-F04 — related payables | **RESOLVED** | Payout batch detail lists ordinal references from Backend `payableIds`. A user can request one selected payable detail; it is capability checked by `payablesUseCase.detail`, identity checked by FIN-006, generation guarded, and aborted on selection change or detail unmount. No bulk requests or mutation controls were added. |
| P10-F05 — read-only availability | **RESOLVED** | Payables, payout batches and periods use concise Vietnamese availability copy; no endpoint IDs or missing-route jargon is shown. |
| P10-F06 — business terminology | **RESOLVED** | Period check descriptions are primary; raw codes are secondary references because no authoritative code-to-label mapping was found. The not-found state is neutral. Period technical IDs, version and revision are removed from prominent list/detail fields. Masked payable identity and bank fields remain the displayed fields; money remains formatted by the shared DTO formatter. |

## Backend evidence and limits

Backend source is the extracted snapshot at `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`; it has no `.git` metadata, so its commit/provenance is not independently verified. The contract inspected is `docs/API-CONTRACT_v2.md` in that snapshot.

- `JobFreeAdmin.Application/Mappers/FinanceMappers/PayableItemMapper.cs`: `EligibleOnly ?? false` is sent to the query; contract section FIN-005 says `eligibleOnly=true` returns eligible payables. No separately verified false-only filter exists.
- `JobFreeAdmin.Application/Services/FinanceServices/PeriodCheckService.cs`: FIN-036 returns not-found both when the period does not exist and when checks are null. The UI therefore says it cannot confirm a result; it does not claim the period has no discrepancies.
- `JobFreeAdmin.Application/Mappers/FinanceMappers/FinanceRunMapper.cs` and `Dtos/FinanceDtos/PeriodChecksDtos/Childs/PeriodChecksDto.cs`: check results carry `periodVersion`, `inputRevision`, run state and freshness. The API contract says input revision and freshness govern financial validity; period version records the version when a run began. No period-version equality is inferred.
- `JobFreeAdmin.Application/Constants/DashboardValues.cs`: freshness values are `FRESH`, `STALE`, `PARTIAL`, and `UNKNOWN`. Only `FRESH` is accepted as affirmative freshness; `PARTIAL` and `UNKNOWN` stay unverified.
- No authoritative check-code localization map was found; descriptions from Backend remain the human-readable text.

The snapshot does not establish deployed API, CORS, or runtime behavior. No live reads were sent.

## Scope preservation

- Preserved all eight read integrations: FIN-005/006/013/014/019/020/036/038.
- Preserved blocked commands FIN-030/031/041/037/039; no financial command or mutation was added or sent.
- No dependency, Public, Backend, database, authentication-foundation, route, capability, or Phase 11 changes were made.
- Pre-existing worktree changes, including unrelated `landing/`, were preserved.

## Validation

- `npm run build`: **PASS** (TypeScript, Landing and Admin Vite builds); existing chunk-size advisory remains.
- `npm run lint`: **FAIL**, 11 errors in seven existing `src/admin/**` files; no R1 file was among the reported failures.
- Targeted ESLint: **PASS** for the seven changed Finance source files.
- `git diff --check`: **PASS**; Git emitted only line-ending advisories for pre-existing tracked edits.
- Automated tests: **NOT_RUN**, as instructed.
- Browser/runtime/live API verification: **NOT_RUN**; no test account or deployed API was used.

## Changed files

- `src/services/admin/finance-read.service.ts`
- `src/pages/admin-system/finance/payables/Payables.page.tsx`
- `src/pages/admin-system/finance/payout-batches/PayoutBatches.page.tsx`
- `src/pages/admin-system/finance/payout-batches/PayoutBatchPayables.tsx`
- `src/pages/admin-system/finance/periods/FinancialPeriods.page.tsx`
- `src/pages/admin-system/finance/periods/PeriodChecksPanel.tsx`
- `src/pages/admin-system/finance/shared/FinanceDetailView.tsx`
- `docs/admin-integration/phases/PHASE_10_R1_REPORT.md`
- `docs/admin-integration/INTEGRATION_PROGRESS.md`
- `docs/admin-integration/BE_FE_ALIGNMENT.md`

**Independent review requested. Phase 11 not started.**
