# Integration Progress Baseline

**Phase:** 00 · **Delivery:** PARTIAL · **Independent verdict:** PENDING · **Phase gate:** CLOSED.

## Status definitions

Implementation status: `CONTRACT_ONLY`, `REGISTERED_PLACEHOLDER`, `PARTIALLY_IMPLEMENTED`, `IMPLEMENTED`, `DISABLED`, `REMOVED_OR_OBSOLETE`, `UNKNOWN`. Runtime, FE applicability, FE integration and E2E statuses are independent columns in the CSV inventories.

## Coverage snapshot

- Contract: 178 unique endpoint IDs parsed from Backend `docs/API-CONTRACT_v2.md` (document says 178); 8 match current registered business routes; 170 are contract-only in this audited source snapshot.
- Frontend supporting API contract: Draft Iteration 1 reserves 27 API family IDs for 27/27 P0 Master Traceability rows; it contains no detailed business endpoint routes. Its default `/api/v2` conflicts with Backend contract `/v1/internal`; endpoint-family crosswalk is unresolved.
- Current server route mappings: 8 business endpoints plus `/health/live` and `/health/ready`; `/metrics` is conditional on configuration and runtime setting was not inspected. Runtime checks: 0.
- Frontend surface inventory: 42 Page/View components plus the login page and three embedded detail/PII surfaces = 46 records; none is a confirmed dedicated Staff Portal screen. Semantic route/screen coverage remains incomplete.
- UI action evidence scan: 235 JSX control/event occurrences including internal navigation and login surface; semantic action, API and permission classification remains open. These are occurrences, not guaranteed unique runtime controls.
- Static route registry mismatch: `router.const.ts` exports only `PUBLIC`, while internal routes reference other members; treat as a likely TypeScript/build blocker until verified by an authorized build.
- Test planning registry: 356 planned positive and authorization/scope-negative rows for 178 contract endpoints; actual test result remains NOT_RUN.
- FE API integrations proven by feature call sites: none confirmed in the inspected scan; API clients exist. Pages rely on mock/local state; per-screen status requires exhaustive source read.
- Backend roles: 3; capabilities: 23. Static role grant sets: 23 AdminSystem, 2 AdminData, 16 Staff.
- Business flows: 3 source-backed read/health flows; full contract flows are not runtime verified; exhaustive flow counts are not asserted.

## Remaining work before review-ready

Complete per-endpoint schema and authorization comparison, per-screen state/action audit, exact flow and phase mappings, test/acceptance reconciliation, skill evidence, and runtime limitation evidence. See `phases/PHASE_00_REPORT.md`. Current report is not a readiness approval.
