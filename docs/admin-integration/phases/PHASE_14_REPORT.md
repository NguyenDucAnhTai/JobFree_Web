# Phase 14 R0 — Audit and Realtime Integration

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P14`
**Status:** `REVIEW_REQUIRED`
**Date:** 2026-12-05

## Workspace and scope

- Frontend branch: `feat/admin-finance-transaction`.
- Frontend baseline/current commit: `976289cecc7b97ecb3a82a29aa166dcce31a52cf` (no commit created).
- The current Admin shell and sidebar were left unchanged. Its `logo_light.svg` is already rendered with `brightness-0 invert`, matching the white treatment on the login wordmark.
- Backend location: extracted `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop` archive. Supplied archive metadata: `08983f558bbcf925feaa02e33719ea1cf93d7fc7`. The directory has no `.git`; metadata cannot be tied to a verifiable HEAD.
- No Public, legacy `src/admin/`, Backend, database, dependency, Authentication foundation, or unrelated business module was changed. No tests, live API calls, or mutations were run.

## Backend evidence and dispositions

| API | Backend source evidence | Capability and scope | Frontend disposition | Runtime |
|---|---|---|---|---|
| AUD-001 `GET /v1/internal/audit-events` | `Endpoints/Audit/AuditEndpoints.cs` registers the route; `AuditService.ListAsync` binds cursor scope to the viewer actor and supports validated filters/cursor. | `principal_capability.manage`; the repository query does not receive a viewer row-scope predicate. Active Admin System PRD requires scoped audit viewing. | **BLOCKED_SCOPE_RECONCILIATION** — no page/service/sidebar item was exposed. | `NOT_TESTED` |
| AUD-002 `GET /v1/internal/audit-events/{auditEventId}` | `AuditEndpoints.cs` registers the route; `AuditService.FindAsync` finds by ID and maps the redacted DTO. | `principal_capability.manage`; detail lookup does not receive viewer/principal scope. | **BLOCKED_SCOPE_RECONCILIATION** — no detail request was exposed. | `NOT_TESTED` |
| RT-001 `GET /v1/internal/realtime/worker-availability` | `Endpoints/Realtime/WorkerAvailabilityEndpoints.cs` registers RT-001; `WorkerAvailabilityService` and mapper produce the aggregate. | `operations.dashboard.read`; region scope and completeness are not established. Frontend adds the Admin System portal and exact capability boundary. | **IMPLEMENTED** at `/admin-system/live-monitor`; no arbitrary region selector or derived totals. | `NOT_TESTED` |
| RT-002 `GET /v1/internal/realtime/worker-availability/stream` | Source writes `text/event-stream`, initial `snapshot`, per-region `delta`, `heartbeat`, and closes at token expiry. A per-actor connection limiter is present. | `operations.dashboard.read`; same Admin System + capability boundary. | **IMPLEMENTED** with authenticated shared transport, event validation, session-bound abort, bounded reconnect, and snapshot resync. | `NOT_TESTED` |

The endpoint statuses are independent: RT APIs are contract-defined and source-implemented, Frontend-connected, but runtime-unverified. Audit routes are source-implemented but Frontend integration is blocked by the scoped-access mismatch. No endpoint is E2E verified.

## Realtime behavior

- `worker-availability.schema.ts` validates the snapshot and each supported SSE event; malformed events are not applied.
- `adminApiClient.ts` adds an authenticated GET stream method using the existing API origin and token provider, without the ordinary 20-second Axios timeout. `adminApi.config.ts` combines page cancellation with the existing session signal and invokes the existing auth recovery path for 401/capability errors.
- `LiveMonitor.page.tsx` reads RT-001 and then consumes RT-002. Stream snapshots replace the aggregate. A delta updates only its region and schedules a coalesced RT-001 read for the official total; the UI never sums regional rows.
- Reconnect uses bounded backoff with jitter, honors numeric `Retry-After` for 429 up to 30 seconds, and stops on session cancellation or authentication/permission failure. This is a read-only reconnect, not mutation replay.
- Backend reconnect begins with a new snapshot; source does not implement the contract's `Last-Event-ID` replay. Synchronization is snapshot-based and not lossless. Region identifiers are shown because no approved region label lookup exists in the inspected source. No region filter, chart, map, online status, or synthetic metric was added.
- Backend `UNKNOWN`/`STALE` freshness is preserved. When the stream disconnects, the last validated snapshot remains visible with an explicit connection state.

## Routes, capability and logo

- New route: `/admin-system/live-monitor`.
- Sidebar: **Giám sát nguồn lực**, in **Vận hành**; the menu is filtered by AUTH-002 capability `operations.dashboard.read`.
- Route and page require Admin System portal membership and the exact capability; Backend remains authoritative.
- Audit routes/sidebar were not added because the Backend/PRD scope mismatch remains unresolved.
- The existing `logo_light.svg` asset is inverted to white in the shared dark sidebar, matching the white login wordmark treatment. No logo asset or Public styling changed.

## Changed files

- `src/api/admin/adminApiClient.ts`
- `src/api/admin/adminApi.config.ts`
- `src/api/admin/contracts/worker-availability.schema.ts`
- `src/services/admin/worker-availability.service.ts`
- `src/routes/router.const.ts`
- `src/routes/admin-system/AdminSystem.route.tsx`
- `src/layouts/internal/AdminSystem.menu.ts`
- `src/pages/admin-system/live-monitor/LiveMonitor.page.tsx`
- `docs/admin-integration/API_INTEGRATION_MATRIX.csv`
- `docs/admin-integration/API_INVENTORY.csv`
- `docs/admin-integration/INTEGRATION_PROGRESS.md`
- `docs/admin-integration/BE_FE_ALIGNMENT.md`
- `docs/admin-integration/phases/PHASE_14_REPORT.md`

## Validation and remaining blockers

- `npm run build`: **PASS** (TypeScript and both Vite builds). Existing chunk-size warnings remain.
- `npm run lint`: **FAIL** due 11 existing errors across 7 out-of-scope legacy `src/admin/**` files; no new errors were reported in Phase 14 files.
- Targeted ESLint for all changed application source files: **PASS**.
- Automated tests: **NOT_RUN**, as requested.
- `git diff --check`: **PASS**. A separate whitespace and CSV-column check including new untracked files also **PASS**.
- Browser/deployed API verification: **NOT_RUN**. Build does not establish CORS, deployed API availability, stream connectivity, or visual runtime behavior.
- Open decisions: Audit row/detail scope; RT region scope and labels; mismatch between RT-002 contract replay semantics and source snapshot behavior.
- Phases 11–13 remain deferred, not completed. Phase 15/16 were not started.

Independent review is requested. No commit, stage, push, or merge was performed.
