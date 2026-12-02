---
name: systematic-debugging
description: >
  Diagnose and resolve JobFree frontend bugs through reproducible evidence,
  root cause analysis, minimal complete fixes and regression verification.
  Apply to build failures, runtime errors, API failures, routing,
  authentication, state, UI defects and merge-related regressions.
---

# JobFree Systematic Debugging

## 1. Purpose and Activation

Use this skill for reported bugs, build failures, runtime errors, incorrect UI behavior, API integration failures, regressions, and merge-related defects. Use Ponytail `full` by default; use `ultra` for approved architectural root-cause reviews when appropriate. Combine with `frontend-testing` and only the relevant domain skills.

Do not claim runtime discovery/activation solely because this file exists.

## 2. Scope and Source of Truth

Confirm task scope and the owning requirements before changing behavior. Derive expected behavior from approved product/API requirements and acceptance criteria; distinguish requirement gaps from implementation bugs. Use `api-contract-integration`, `admin-ui-design`, or `security-review` where relevant rather than duplicating their domain rules.

Do not expand to unrelated cleanup, architecture changes, dependency changes, or other modules without authorization.

## 3. Reproduce Before Fixing

Capture expected versus observed behavior, affected feature/route, environment, user role when relevant, reproduction steps, error evidence, frequency, and preconditions. Reproduce when authorized and feasible. If not reproduced, state the limitation and work from available evidence; do not claim reproduction.

When feasible, preserve failing before-fix evidence and re-run the relevant reproduction or focused regression check after the fix. If before-fix reproduction is unavailable, explain why, identify alternative evidence, and state the remaining uncertainty. Never fabricate a failure, deliberately reintroduce a defect into user work, or use destructive Git operations to create evidence.

Never use live financial mutations, production data, or active security tests as a diagnostic shortcut without explicit authorization and a suitable controlled environment.

## 4. Collect Evidence

Inspect only relevant evidence: safe stack traces, browser console/network metadata, source/callers, state transitions, current Git status/diff, recent history, actual build/lint output, and current test results. Redact secrets and sensitive data; do not dump `.env` or raw sensitive payloads.

Do not treat old command output, an earlier test run, or a familiar error message as evidence of current root cause.

## 5. Isolate the Fault

Classify plausible layers: rendering/CSS, interaction, state, routing, authentication, authorization, DTO mapping, API contract/transport, Backend, environment, dependency/build config, or merge integration. Separate observed facts from hypotheses. Avoid changing multiple unrelated layers at once without evidence.

Inspect actual entry points, callers, exports, and boundaries before editing. For shared code, identify every affected caller and surface.

## 6. Root Cause Analysis

Trace the failure to its origin. Form a specific hypothesis and test it with the smallest safe diagnostic check. Distinguish root cause, symptom, contributing factor, and unverified hypothesis. An error message alone does not establish its cause.

Do not mask symptoms with arbitrary defaults, timeouts, retries, mock data, disabled validation, or weakened security. Fix the verified cause with the smallest complete change.

## 7. API and Network Debugging

Follow `api-contract-integration`. Check actual URL/method/configuration, request metadata, auth context, response status/shape, error mapping, cancellation/stale response behavior, and contract readiness as relevant. Do not log secrets or raw sensitive bodies.

Do not invent endpoints/fields, disable CORS/CSRF/auth controls, make unauthorized live requests, or blindly retry a mutation. Backend behavior is unverified unless directly evidenced.

## 8. Build and Dependency Debugging

Inspect real package scripts, imports/exports, aliases, lockfile, TypeScript/ESLint/Vite configuration, and installed package state. Distinguish missing dependency/file/export, type mismatch, configuration error, version incompatibility, and existing lint debt.

Do not install/upgrade/remove dependencies without authorization. Do not use `any`, `@ts-ignore`, lint suppression, or config weakening as an automatic fix. Preserve lockfiles and user changes.

## 9. Routing and Authentication Debugging

Inspect the active entry point, route factories/constants, layouts, guards, session initialization, and owning console. Verify route ownership, direct/deep links, redirects, initialization, roles, and Public/Admin isolation as relevant.

Do not bypass guards or enable mock authentication to conceal a routing/session failure. Frontend authorization is not Backend authorization.

## 10. UI and State Debugging

Trace the actual data flow, component props/state ownership, derived state, effects/dependencies, closures, requests/races, list keys, and loading/error states. Check responsive layout and accessibility when affected.

Avoid adding unnecessary state/effects to compensate for wrong data flow. Prefer correcting the original source of truth.

## 11. Merge and Regression Debugging

Inspect current Git status and relevant history using read-only commands. Preserve staged, unstaged, and untracked user work. Distinguish missing files, broken references, and incomplete merge integration; compare history before recovering code.

Do not reset, clean, stash, force-checkout, overwrite unrelated files, commit, push, or resolve unrelated conflicts without explicit authorization. Avoid restoring whole historical files when a smaller repair preserves valid changes.

## 12. Minimal Complete Fix

Apply Ponytail: fix verified root cause, reuse existing helpers/components, preserve product behavior/security/accessibility, update affected callers, and avoid unrelated refactoring or speculative abstraction. Add a focused regression check when existing infrastructure allows.

If the correct fix exceeds authorized scope, stop that change, explain the evidence and required scope, and continue any independent authorized work.

## 13. Verification

Use `frontend-testing` when relevant. When feasible, verify the root-cause hypothesis, retain before-fix failure evidence, re-run the reproduction/regression check after the fix, and check affected callers/workflows. Confirm expected behavior and relevant failure behavior remain intact; check security/accessibility and Git scope where affected. If before/after or runtime verification cannot be performed, report why and the remaining uncertainty; source changes alone do not prove runtime resolution.

Do not claim runtime resolution based only on static inspection. Mark unrun checks `NOT_RUN` and unavailable verification `BLOCKED` with reason.

## 14. Debugging Report

Report issue and reproduction status, evidence, verified root cause or remaining hypothesis, affected files, minimal fix, checks/results, baseline issues, unresolved blockers, skipped checks, and residual risk.

Useful states include `ROOT_CAUSE_VERIFIED`, `ROOT_CAUSE_UNVERIFIED`, `FIX_IMPLEMENTED`, `RUNTIME_VERIFIED`, `RUNTIME_UNVERIFIED`, and `BLOCKED`. These are report labels, not application enums.

## 15. Out of Scope

This skill does not authorize unrelated repairs, dependency changes, destructive Git actions, security bypasses, live mutations, production access, or Backend changes. Follow the task's explicit scope and required approvals.
