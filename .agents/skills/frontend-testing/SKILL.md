---
name: frontend-testing
description: >
  Plan, implement and verify risk-based testing for JobFree frontend
  applications. Apply to unit, component, integration, end-to-end, regression,
  accessibility, API contract and acceptance testing, including build and lint
  verification and test evidence reporting.
---

# JobFree Frontend Testing

## 1. Purpose and Activation

Use this skill for feature implementation, bug fixes, refactoring, test creation, regression checks, release readiness, and acceptance verification. Combine with Ponytail and only the relevant domain skills: `admin-ui-design`, `api-contract-integration`, `security-review`, or `systematic-debugging`.

Do not require a full suite for documentation-only or cosmetic changes. Skill file presence does not prove runtime discovery or activation.

## 2. Source of Truth

Derive expected behavior from the owning requirements, approved API contracts, and acceptance criteria. Preserve stable requirement/screen/acceptance IDs where applicable.

Tests must not define new business policy. Do not accept current buggy behavior as correct merely because it is implemented. If a requirement is ambiguous, report the gap instead of encoding a guess.

## 3. Current vs Target Test Infrastructure

Inspect `package.json`, lockfile, installed packages, scripts, config, test files, and any external runner before making claims.

At the inspected repository baseline, scripts include build variants and `lint`, but no `test` script. No test files or runner config were found, and Vitest, Testing Library, MSW, Playwright, and Jest are not declared or present in `node_modules`. No CI workflow was found in the repository. Postman CLI is an external API tool, not a Frontend test runner; verify its availability in the current environment before use.

The shared Admin UI design document names Vitest + Testing Library as a target baseline, Playwright for critical E2E, and deterministic API fixtures/MSW. These are target standards, not current installed/configured infrastructure. Recheck before each task. Do not install test dependencies or create test configuration without authorization. If required verification cannot run, report `BLOCKED` or `NOT_RUN` with the actual reason.

## 4. Risk-Based Testing Strategy

Choose the smallest reliable checks for the change's user and business impact. Use unit checks for isolated logic, component checks for visible interaction, integration checks for connected boundaries, E2E for critical complete workflows, and regression tests for fixed defects. Add accessibility, responsive, or security checks when the change affects those concerns.

Line coverage alone is not a quality measure. Avoid broad tests that duplicate the same behavior or test private implementation details.

Risk-based selection scopes optional checks; it does not waive mandatory acceptance, accessibility, security, or business requirements for the affected feature or vertical slice. Distinguish local change verification, feature acceptance, P0 acceptance, and release readiness. Missing infrastructure or authorization leaves the applicable gate `NOT_RUN` or `BLOCKED`, never passed.

## 5. Unit Testing

When a suitable runner exists, prioritize meaningful logic such as formatters, validators, query normalization, DTO mapping, state/error mapping, permission helpers, and date/time or money presentation.

Use deterministic synthetic inputs. Cover relevant normal, boundary, missing/null/zero, and invalid cases. Preserve canonical money and state semantics; do not encode unresolved policy.

## 6. Component Testing

Verify user-observable behavior: rendering, accessible names/labels, keyboard use, form validation, pending/disabled actions, loading, empty/error states, success feedback, dialog focus, and permission-aware UI where applicable.

Prefer semantic queries over fragile selectors when supported by existing tools. Hidden controls are not proof of server authorization.

## 7. API Integration Testing

Follow `api-contract-integration` when applicable. Verify only contract-supported method/path, parameters/headers, DTO mapping, auth context, error mapping, pagination/filter/sort, cancellation/stale responses, version conflicts, idempotency, duplicate submission, and unknown outcomes.

Use controlled fixtures for isolated tests. Mock-backed E2E is valid evidence of the complete Frontend workflow under those fixtures when actually run; it is not live Backend verification. Distinguish mock integration, mock-backed Frontend E2E, live API verification, and live end-to-end verification. Mock evidence does not prove server authorization/RLS, provider execution, production financial integrity, or API availability. Never label mocked results as live evidence or hide which boundaries were mocked.

## 8. E2E and Acceptance Testing

Test complete workflows only when suitable infrastructure and authorization exist. Consider session restoration, role navigation, deep links/protected routes, Admin reads/forms/commands, maker-checker, financial operations, evidence/export lifecycle, and Public/Admin regression as relevant.

Live tests require an approved target environment and scope. No real financial mutations or active security tests without explicit authorization. Avoid production user data.

## 9. Admin-Specific Test Matrix

Use owning PRDs and the shared Admin UI design. Cover applicable successful complete data, initial loading/refresh, successful empty results, network/API failure, unauthenticated/forbidden, not-found, validation, conflict, stale/partial, and unknown outcomes.

Keep zero distinct from missing or unavailable. Test permission and financial safeguards against actual contracts. Do not invent expected results for unresolved business rules. When accepting a P0 screen or vertical slice, require all applicable fixture states in the shared Admin design: success, loading, empty, error, stale/partial, forbidden, and conflict/not-found where applicable. Focused regression checks are appropriate for a small edit that does not claim full P0 acceptance. Do not claim P0 acceptance with missing or unexecuted required coverage.

## 10. Public and Shared UI Regression

When shared infrastructure, styles, or components change, verify affected Public routes/layouts and isolation. Check relevant navigation, responsive behavior, SEO metadata, forms, accessibility, analytics behavior, and shared CSS.

Static source inspection does not prove visual behavior. Do not claim browser/visual verification unless performed at the relevant viewport and route.

## 11. Test Data and Fixtures

Use minimal, deterministic synthetic data that matches approved contract semantics. Never include real credentials, tokens, PII, bank details, or raw provider payloads. Label demo/mock fixtures clearly. Do not change production behavior merely to simplify tests.

## 12. Build, Lint and Type Verification

Inspect actual scripts and run relevant build/lint checks for code changes. Separate baseline, new, unrelated, and environment failures. A successful build does not prove runtime behavior.

Do not suppress lint rules, weaken TypeScript settings, or delete failing tests solely to get a green result. Report command and exit status accurately.

## 13. Regression and Bug-Fix Testing

For a non-trivial bug fix, add/update a focused regression test when existing infrastructure permits. If no suitable runner exists, use only an authorized minimal deterministic self-check or report the verification limitation. Do not install an entire test framework for one small fix without approval.

Verify affected callers and related workflows; keep regression coverage tied to the corrected behavior rather than implementation details.

## 14. Evidence and Completion Report

Record applicable requirement/acceptance reference, test scope, environment, command, exit status, test count, relevant failure evidence, mock/live status, baseline failures, unverified paths, and remaining risks.

Use `PASS`, `FAIL`, `NOT_RUN`, `NOT_APPLICABLE`, or `BLOCKED`. Never report a check that was not executed as passing.

For each applicable acceptance criterion, map its ID and expected behavior to the actual verification method/evidence, result, mock/live boundary, and remaining gap. Passing individual checks is not full feature or phase acceptance while mandatory criteria remain unverified. Keep detail proportional to task size.

## 15. Out of Scope

This skill does not authorize dependency installation, production tests, live mutations, security exploitation, unrelated code changes, or invented business behavior. Get explicit authorization for those actions and follow the owning requirements.
