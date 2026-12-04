# Phase 07B — Incident & Support (R0)

## Status

Implementation is source-connected and awaits independent review and authenticated user verification. No live Backend request or case mutation was performed during implementation.

## Backend evidence

The user-designated extracted Backend snapshot is `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop` (no `.git` metadata). Its `Program.cs` registers `MapCases` and `MapCaseWrites`; `CaseEndpoints` and `CaseWriteEndpoints` register CASE-001 through CASE-007. The endpoint groups require `support.case.manage`. The Frontend canonical API contract has family-level CASE reservations only; endpoint-level request/response details were checked against the Backend `docs/API-CONTRACT_v2.md` and source DTOs, validators, and services.

Backend source enforces `admin_system` visibility across cases and assigned-case scope for other eligible operators. The list query does not provide a supported “my assigned cases” filter; the Staff page therefore relies on Backend scope and does not client-filter authorization. Out-of-scope detail access is returned as not found by the service.

## Implemented

- Production routes: `/admin-system/cases` and `/cskh/cases`, each under its existing authenticated role layout and `support.case.manage` guard.
- Navigation entries are capability-filtered in Admin System and Customer Support.
- Shared page renders the Backend list, supported filters, numbered pagination, detail, cursor history, manual case creation, and Backend-supported state transitions. There is no demo data or fallback.
- Zod schemas validate list/detail/event and command response/request envelopes. Shared Admin API supplies the existing verified-session token boundary.
- Mutation commands use UUID idempotency keys; state transitions include `expectedVersion` and `If-Match`. A retry after an uncertain outcome retains the same key only for the unchanged intent. No automatic retry is performed.
- List/detail/events have separate loading/error/retry states and abort on navigation/request lifecycle changes. Backend 503 remains an error and is not rendered as an empty queue.

## Deliberately unavailable actions

- CASE-005 assignment: Backend requires an active assignee with `support.case.manage`, but no approved staff/principal lookup is present in this phase. The UI does not accept a manually typed UUID or invent staff records.
- CASE-006 findings: requires at least one clean, submitted evidence ID. No authorized evidence upload/lookup flow is present in this phase, so the UI explains the blocker and does not offer a fake submit action.
- CASE-007 `RESOLVE`: requires a resolution code appropriate for the case type and sufficient clean evidence/finding. No resolution-code catalog/lookup is present in the accessible contract/source set; the UI does not guess a code. Supported REQUEST_EVIDENCE, ESCALATE, and DISMISS transitions are shown only for states allowed by `CaseStateMachine`.
- CASE-002 creation is limited to a manual, unlinked case. Linked-source creation depends on Client Backend source existence queries and is not offered through raw IDs.

## Contract/source reconciliation

- Backend `CaseValues.Types` contains three values (`CASH_PAYMENT_DISPUTE`, `EMPLOYER_NON_PAYMENT`, `WORKER_RECEIVABLE`) beyond the contract’s documented type list; the UI currently includes these source-returned values to avoid rejecting existing rows. Contract follow-up is required.
- The contract describes resource scope as inferred from the screen; Backend source concretely applies Admin System all-case scope and assigned-only scope to other eligible roles.
- The source comments identify Client Backend query requirements for linked-source validation. Their runtime availability was not checked; no cause for any possible 503 is asserted.

## Verification limits

`npm run build` passed, including TypeScript, public Vite, and Admin Vite builds (Vite reported the existing >500 kB chunk advisory). Targeted ESLint passed. `npm run lint` reports 11 existing errors, all under legacy `src/admin/**`; no P07B errors remain. `git diff --check` passed. Automated tests were not added or run under the task’s no-test instruction. Backend runtime, CORS, token/API-origin configuration, browser rendering and mutation behavior remain unverified. User should open the two routes after signing in and verify access/data in their browser; no credentials or tokens should be shared in chat.
