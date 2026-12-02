# Admin API Integration Planning

**Status:** Phase 00 audit draft; independent review required. **Audited:** Frontend `clone-all-screen` at `fe4f581b1d1b1fa1a148c004353fa3d9b799765a`; Backend `develop` at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`.

## Reading order

1. `phases/PHASE_00_REPORT.md` — scope, evidence, coverage and limitations.
2. `MASTER_PLAN.md` — approved 18-phase sequence and gates.
3. `API_INVENTORY.csv` and `API_INTEGRATION_MATRIX.csv` — endpoint source and integration mapping.
4. Screen/action and capability matrices — Frontend evidence and access mapping.
5. Portal, authorization, navigation, business flow, state-machine and security documents.
6. `BE_FE_ALIGNMENT.md`, dependencies, progress and test matrix.

## Ownership and precedence

This folder owns the integration audit and phase execution plan. Backend current behavior is established by the audited Backend source at its recorded commit. Intended product behavior is governed by the active Frontend documentation index: `docs/prd-reference/JobFree_Documentation_Index.md`, then its owning Admin System/Admin Data Source of Truth, shared shadcn UI design, and referenced supporting contracts. The Backend `docs/API-CONTRACT_v2.md` is a contract source, not evidence that every endpoint is implemented. Record conflicts in `BE_FE_ALIGNMENT.md`; do not silently choose a winner.

## Update conventions

- Keep stable endpoint, screen, action, test and finding IDs.
- Keep implementation, runtime, applicability, integration and E2E status separate.
- Cite repository-relative path and line/section where practical; record commit for source evidence.
- Never copy credentials, environment values, tokens or production data into these documents.
- A contract or UI proposal is not an implemented capability.
- Independent review is required before Phase 01; no auto-advance.

## Audit limitations

The inventory is evidence-led, but Phase 00 is **PARTIAL**: runtime was not exercised; semantic classification of all 235 UI control/event occurrences, effective role/scope mapping, and source-to-contract DTO reconciliation remain open. Contract screen references are recorded separately from actual Frontend integration evidence. See the phase report.
