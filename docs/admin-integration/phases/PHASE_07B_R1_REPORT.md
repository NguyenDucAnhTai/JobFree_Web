# Phase 07B R1 — Case Management Completion

## Status

Implementation is complete at source level and awaits independent review and authenticated user verification. No production mutation or live API request was performed.

## Revision dispositions

| Finding | Status | Evidence |
| --- | --- | --- |
| CASE-F01 — Module architecture | RESOLVED | Shared page now orchestrates screen state; feature components, intent model, module service, and use cases are separated under `src/pages/shared/case-management/`. Portal entry points remain unchanged. |
| CASE-F02 — API identity comments | RESOLVED | `src/services/admin/case.service.ts` identifies CASE-001 through CASE-007 with method and current Backend path. |
| CASE-F03 — Mutation preconditions and lock | RESOLVED | Create and transition validate input, current actor/session/capability and case state before dispatch, then acquire synchronous per-intent locks released in `finally`. |
| CASE-F04 — Idempotency intent | RESOLVED | Intents are held in memory and keyed by actor ID, auth subject, session, resource and intent group; normalized payload/version/key are retained. Uncertain outcomes keep the same intent; idempotency conflicts block resubmission. |
| CASE-F05 — Receipt handling | RESOLVED | Transition receipts must match `resourceType=cases`, the requested case ID and expected next version for `APPLIED`; `ACCEPTED` remains pending and is not reported as applied. Invalid receipts are treated as uncertain. |
| CASE-F06 — Uncertain outcome UX | RESOLVED | Dialogs can close after a request settles. In-memory intent survives dialog/page component remounts for the same actor/session/resource; payload is not persisted to browser storage. |
| CASE-F07 — Request lifecycle | RESOLVED | List/detail/events and cursor requests use abort signals and authorization/request identity checks. Detail and event loading/errors are separate. No empty history is rendered before a successful event response. |
| CASE-F08 — Operator-facing language | RESOLVED | Event labels map the Backend enum names; Worker-facing terminology and resolution headings are localized. API error bodies are not rendered by mutation feedback. |
| CASE-F09 — Backend blockers | PARTIAL | CASE-002 stays manual/unlinked; CASE-005 lacks an approved assignee lookup; CASE-006 requires clean submitted evidence; RESOLVE requires a supported resolution code and evidence/finding. |

## API-to-UI mapping

- CASE-001: queue, filters and numbered pagination.
- CASE-002: manual, unlinked case creation only.
- CASE-003: detail dialog.
- CASE-004: event timeline and cursor pagination.
- CASE-005: service contract only; assignment UI remains unavailable pending approved staff lookup.
- CASE-006: service contract only; findings UI remains unavailable pending evidence workflow.
- CASE-007: REQUEST_EVIDENCE, ESCALATE, and DISMISS where permitted by the Backend state machine. RESOLVE remains unavailable until its required code/evidence sources exist.

The Backend contract allows `APPLIED` and `ACCEPTED` command receipt statuses. The current transition implementation returns an applied receipt; the UI nevertheless treats an accepted receipt as pending. The source serializer returns uppercase event enum names (`ASSIGNMENT`, `STATUSCHANGE`, `NOTE`, `FINDING`, `EVIDENCEREQUEST`, `ESCALATION`), which are localized in the timeline.

The extracted Backend source is located at `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`; it is an archive without Git metadata. The current source has three case types absent from the contract’s documented list: `CASH_PAYMENT_DISPUTE`, `EMPLOYER_NON_PAYMENT`, and `WORKER_RECEIVABLE`. This discrepancy remains for Backend/contract reconciliation.

## Files changed in R1

- `src/pages/shared/case-management/CaseManagement.page.tsx`
- `src/pages/shared/case-management/components/CaseDetailDialog.tsx`
- `src/pages/shared/case-management/components/CaseFilters.tsx`
- `src/pages/shared/case-management/components/CaseFindings.tsx`
- `src/pages/shared/case-management/components/CaseStatusTabs.tsx`
- `src/pages/shared/case-management/components/CaseTable.tsx`
- `src/pages/shared/case-management/components/CaseTimeline.tsx`
- `src/pages/shared/case-management/components/CaseTransitionForm.tsx`
- `src/pages/shared/case-management/components/CreateCaseDialog.tsx`
- `src/pages/shared/case-management/models/case-management.model.ts`
- `src/pages/shared/case-management/services/case-management.service.ts`
- `src/pages/shared/case-management/usecases/caseManagement.usecase.ts`
- `src/services/admin/case.service.ts`
- `src/api/admin/contracts/case-management.schema.ts`

## Verification

| Check | Result |
| --- | --- |
| `npm run build` | PASS — TypeScript plus public and Admin Vite builds. Existing Vite chunk-size advisory remains. |
| Targeted ESLint on the CASE module, global CASE service and contract schema | PASS — no findings. |
| `npm run lint` | FAIL — 11 existing findings, all under legacy `src/admin/**` (AdminAuthContext, PayOSRealtimeView, useAdminLogin, RefundsWithdrawalsPage, WalletsTransactionsPage, ManualAssignmentPage and `src/admin/types/common.ts`). No CASE file findings. |
| `git diff --check` | PASS — Git emitted line-ending conversion advisories for pre-existing working-tree files only. |
| Additional whitespace scan for the new CASE module/report | PASS. |
| Automated tests | NOT_RUN — explicitly prohibited by this task. |
| Browser/API runtime and route behavior | NOT_RUN — no authenticated browser/API session was used; no live case data or mutation was sent. |

The R1 build confirms both public and Admin bundles compile. It does not verify deployed API availability, CORS, authentication, guarded route access, or live state transitions.

Uncertain intents are intentionally memory-only. They survive closing/reopening the dialog and route component remounts within the same running tab, but not a full browser reload or process restart. Since there is no approved command lookup endpoint and CASE-002 has no post-create ID lookup, users must not reload during an uncertain outcome; after a reload, reconciliation requires administrator assistance.

## Routes

- Admin System: `/admin-system/cases`
- Customer Support: `/cskh/cases`

Both existing guarded entry points remain in place. User verification is pending.
