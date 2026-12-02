---
name: admin-ui-design
description: >
  Design, implement, redesign and review JobFree administrative interfaces
  using the approved shared shadcn/ui design system. Apply to Admin System,
  Admin Data, operational dashboards, data tables, administrative forms and
  internal workflows while preserving permissions, API contracts,
  accessibility and public isolation.
---

# JobFree Admin UI Design

## 1. Purpose and Activation

Use this skill for Admin System and Admin Data interfaces, their shared UI, operational dashboards, tables, forms, and approved internal workflow redesigns.

Customer Support may reuse applicable shared internal UI rules only when its own requirements and task scope allow. This skill is not Customer Support's product authority.

Do not apply this skill to public marketing pages, public redesigns, or unrelated backend implementation. For `src/admin/`, first establish the active entry point, product owner, and applicable requirements. Do not assume or initiate a migration from the legacy Admin app.

Use Ponytail alongside this skill when available. Plugin installation, skill discovery, and activation are distinct; do not claim activation merely because this file exists.

## 2. Source of Truth and Conflict Resolution

Read `docs/README.md` and `docs/prd-reference/JobFree_Documentation_Index.md` first. Then use:

- `docs/prd-reference/JobFree_PRD_Admin_System_Source_of_Truth.md` for Admin System behavior.
- `docs/prd-reference/JobFree_PRD_Admin_Data_Source_of_Truth.md` for Admin Data behavior.
- `docs/prd-reference/JobFree_Admin_UI_System_Design_shadcn.md` for shared Admin UI architecture and visual rules.
- `docs/prd-reference/supporting/JobFree_Canonical_Data_Model_Conflict_Resolution_v1.1.md` for canonical state, money, privacy, and integrity invariants.
- `docs/prd-reference/supporting/JobFree_API_Contract_v2.0.md` for API, permissions, errors, concurrency, idempotency, and data freshness.

Follow platform/developer instructions and the user's explicit scope first. For product semantics, follow the documentation index precedence: canonical invariants, owning Admin PRD, shared UI/API contracts, then implementation. Existing implementation proves only current behavior; it does not override an approved product invariant. Report conflicts instead of silently resolving product policy.

## 3. Admin Design Read

Before implementation, state a concise **Admin Design Read** identifying:

- Console, owning feature, users/roles, and primary operational task.
- Screen type and required information density.
- Existing layout/components and current versus target behavior.
- API, permission, sensitive-data, and high-risk action boundaries.
- Responsive and accessibility constraints.

For redesigns, inspect and audit the current screen before proposing changes. Do not use the marketing-oriented Design Taste dials as mandatory Admin controls.

## 4. Current vs Target Architecture

Verify the selected route, entry point, module, and imports in the current repository before editing. In this repository, the role-routed Admin System, Admin Data, and Customer Support surfaces live under `src/routes/`, use guards, and share `src/layouts/internal/`. The separate `src/admin/` tree is a legacy Admin application with its own entry point.

The shared Admin design document describes a target architecture, including source-owned shadcn primitives under `src/components/ui`, shared compositions under `src/components/admin`, and feature-owned domain composition. Do not describe target pieces as implemented unless code verifies them. Do not create target routes or migrate legacy screens unless an authorized implementation task asks for it.

Respect target dependency direction: UI primitives have no domain rules; shared compositions receive typed domain values/actions; feature modules own domain composition; API modules do not import React; Admin Data and Admin System do not import each other's page components; public modules do not import Admin-only UI or theme files.

## 5. Visual Design System

Follow `docs/prd-reference/JobFree_Admin_UI_System_Design_shadcn.md`; do not invent a competing token system. Preserve JobFree identity while making operational state and actions easy to scan.

- Scope Admin semantic CSS variables to the internal Admin root (the design document gives `[data-admin-console]` as an example). Never modify public CSS variables as a side effect.
- Use JobFree yellow as a restrained action/accent signal. Use white/near-white work surfaces, readable near-black text, restrained borders, and distinct semantic info/success/warning/destructive colors.
- Status must not rely on color alone. Use text and, where helpful, a consistent icon.
- Use the documented type scale: H1 24/32, H2 18/28, body 14/20, dense table 13/18. Avoid viewport-scaled Admin type.
- Follow 4px base spacing with the documented 8/12/16/24/32 rhythm. Controls use 6–8px radius; panels/cards stay at or below 8px except where a primitive requires otherwise.
- Keep visible, high-contrast 2px focus indicators. Align numbers consistently and use tabular numerals for money/counts where useful.
- Use a 1440px desktop reference, support down to 1024px, and keep content within the documented 1600px maximum. Dense tables may scroll horizontally rather than make critical labels unreadable.
- At narrower widths, move secondary filters/actions into supported Sheet or overflow controls while keeping critical state and primary action accessible.
- Prefer unframed page sections. Reserve cards for repeatable units such as KPI or queue items; avoid nested card stacks.
- Avoid marketing hero compositions, decorative gradients, and effects without an operational purpose.
- Use motion only for purposeful state or feedback; respect reduced motion.

## 6. Component and Dependency Policy

The shared Admin UI document names shadcn/ui as the primary Admin component foundation, with source-owned primitives in `src/components/ui/`. Inspect that directory and existing shared compositions first; reuse them rather than forking Admin System and Admin Data variants.

Primitives must preserve keyboard, ARIA, and focus behavior; use existing `cn()` and `class-variance-authority` conventions where present. Keep domain fetching, permission decisions, and financial calculations out of primitives. Use the existing `lucide-react` icon family and accessible names/tooltips for unfamiliar icon-only actions.

Check `package.json` before importing any library. The documented TanStack Query, TanStack Table, Vitest, Testing Library, and Playwright entries are target standards, not proof that those packages are installed. Do not install dependencies automatically. Do not add/remove/upgrade packages without user authorization, and do not add wrappers or abstractions for hypothetical future screens.

## 7. Admin Shell and Navigation

Follow the owning design documentation for the target AdminShell, permission-aware navigation, top bar, breadcrumbs, PageHeader, route outlet, error boundary, and primary/overflow actions.

Preserve current routes and navigation semantics. Verify actual route constants and ownership; do not invent route namespaces, role names, or permissions from target examples. Navigation visibility is a usability aid, never authorization. Do not change shared shell architecture without an approved implementation task.

Establish the trusted session and server-derived effective permissions before protected requests or rendering. Enforce permission-aware access on direct URLs and deep links; redirect unauthenticated users only through an approved flow and validate safe return URLs. Render forbidden states without fetching protected records, and follow endpoint existence-disclosure rules for not-found. On expiry, identity/scope change, or permission revocation, clear protected state and prevent old requests from repopulating it. Server authorization and RLS remain authoritative; see `security-review` and `api-contract-integration` for lifecycle details.

## 8. Tables and Operational Lists

- Use typed columns and stable row identity. Show approved human-readable values as primary labels; do not fabricate missing display values or expose internal IDs as the main label when an approved label exists.
- Implement search, filters, sorting, pagination, selection, and bulk actions only as supported by the endpoint contract. Use server pagination/sort/filter for unbounded data; never simulate server-wide behavior over only the loaded page.
- Synchronize filters and pagination with the URL when the route/API supports them. Do not invent filter parameters.
- Normalize supported URL filters into stable query identity scoped by feature/endpoint and, when defined, current identity, permissions, and scope. Preserve server pagination, sorting, and filtering semantics; do not reuse cursors after filter, sort, or scope changes.
- Cancel superseded requests where supported and prevent stale responses overwriting newer results. Invalidate or update only affected query data after the command's documented success condition; retain server freshness separately from client cache age.
- Keep selection consistent when filters or data versions change. Bulk commands must revalidate selected objects on the server.
- Show distinct initial loading, refreshing, successful-empty, error, forbidden, stale, and partial-data states as applicable. An error or incomplete query is not an empty result; do not silently present stale/partial data as fresh.
- Format dates, status, and money using approved semantics. A status badge receives its domain/state; presentation labels/colors do not define state.
- Exclude hidden PII before it reaches the browser. Responsive dense tables may scroll horizontally rather than hide critical fields or shrink text below readability.

## 9. Dashboard and Analytics

Use owning PRD and metric-registry definitions. A KPI or chart displays approved server values; UI components do not create canonical business formulas.

Show applicable metric identity, unit, time range/cutoff, freshness, watermark, and drill-down context. Keep zero, missing, stale, partial, and unavailable values distinct. Do not fabricate totals, trends, comparisons, or percentages. Use a chart only when it improves interpretation and provide an accessible textual/table alternative. A chart is not a financial ledger.

## 10. Forms and Commands

Follow existing form patterns and the documented React Hook Form + Zod direction where applicable. Check installed packages and actual request DTOs first. Client schemas improve UX but never replace server validation.

Forms and commands should provide accessible labels, field errors and summary, server error mapping, pending state, duplicate-submit protection, clear success/failure feedback, and input preservation where appropriate. Warn before losing materially dirty input. Destructive actions require explicit confirmation. Include reason/evidence fields whenever the contract requires them.

Use named domain commands for high-risk operations, not generic CRUD. Do not hide backend business rules in presentation components, silently retry non-idempotent mutations, or claim a mutation succeeded before server confirmation.

## 11. Async and Error States

Model applicable initial loading, refreshing, successful empty, validation failure, network failure, unauthenticated, forbidden, not-found, conflict, stale, partial, rate-limited, and unknown-outcome states.

Never silently substitute mock data or render an API failure as an empty list. Retain important errors in the relevant page/form; transient notifications may supplement but not replace them. Retry behavior must follow the API contract and preserve user input where possible.

## 12. Permissions and Sensitive Data

Follow the owning PRD and canonical/API rules. Frontend guards, disabled controls, and hidden buttons improve UX only; server authorization and RLS remain authoritative. Do not invent permission keys, role names, scopes, or client-supplied authority claims.

Use masked/scoped DTOs by default. Do not fetch hidden PII “just in case”, expose raw secrets/bank/provider payloads in generic props, logs, analytics, or error reports, or persist signed evidence URLs. Privileged access must follow an approved endpoint, scope, expiry, and audit policy. Do not claim security is verified solely from frontend behavior.

## 13. Financial and High-Risk Operations

Follow canonical money/state invariants and the owning PRD. Keep completion, payment confirmation, fund release, payout, refund, and ledger effects distinct. Render money from the approved integer representation; do not use floating-point arithmetic for canonical calculations or silently recompute history with current pricing rules.

Where the command contract requires them, show affected object and impact preview, reason/evidence, current state/freshness, and explicit confirmation. Carry `expected_version` for mutable aggregates and `Idempotency-Key` for applicable financial/external-effect commands. Preserve maker-checker separation; approval is not execution and must not create an implicit financial effect.

Do not optimistically update or blindly retry approvals, monetary execution, period close, RBAC, verification, or sensitive configuration. On conflict, refresh and re-evaluate. On `UNKNOWN_RESULT`, show the inquiry/reconciliation path; never treat it as confirmed success/failure or issue a new execution key. Do not invent thresholds, state transitions, or financial policy.

Use shared compositions such as MoneyCell, CommandDialog, ApprovalPanel, AuditTimeline, and EvidenceViewer only when they exist or the authorized task includes creating them; follow each documented responsibility and avoid implying a component is already implemented.

## 14. Responsive Design and Accessibility

Preserve keyboard operation, logical tab order, visible focus, accessible names/labels, dialog focus management, sufficient contrast, reduced motion, and status cues that do not rely on color. Keep dense operational information readable; move secondary controls before removing critical information. Verify the requested viewport range and workflows before claiming responsive support.

## 15. Implementation Workflow

1. Confirm task scope, console ownership, and applicable source documents.
2. Inspect current route, entry point, UI, components, and API/permission boundaries; separate current state from target design.
3. State the Admin Design Read; audit existing UI for redesigns.
4. Reuse existing primitives/compositions and choose the smallest complete solution.
5. Implement only the authorized surface; preserve neighboring console and Public behavior.
6. Run applicable checks and report results honestly.

Scale the review to task size. A small UI fix does not require a broad architecture exercise.

## 16. Pre-flight Verification

Mark each applicable item `PASS`, `FAIL`, `NOT_RUN`, `NOT_APPLICABLE`, or `BLOCKED`:

- Correct console, owner, routes, and source-of-truth requirements.
- Current/target distinction and reuse of existing components.
- Public/Admin isolation and authorized file scope.
- No unauthorized dependency or design-system change.
- API semantics, pagination, error mapping, and server confirmation.
- Loading, empty, error, stale/partial, forbidden, and conflict states as relevant.
- Table/form behavior, permissions, PII, and security boundaries.
- Financial safeguards and audit requirements when applicable.
- Responsive behavior, keyboard/focus, contrast, labels, and reduced motion.
- Relevant build, lint, and tests; diff/scope preservation.

Do not require irrelevant checks for a trivial change. Never minimize effort by weakening mandatory security, accessibility, or business requirements.

When accepting a P0 screen or vertical slice, require the complete applicable fixture matrix in the shared Admin UI design: success, loading, empty, error, stale/partial, forbidden, and conflict/not-found where applicable. A small change may use focused regression checks, but those do not claim full P0 acceptance. Risk-based selection cannot waive mandatory acceptance criteria; report required checks that cannot run as `NOT_RUN` or `BLOCKED`.

## 17. Completion Report

Report the console/feature, concise outcome, changed paths, verification statuses, skipped checks, known gaps, and remaining risks. Do not claim visual/browser verification, runtime skill activation, API availability, or security verification unless actually established.

## 18. Out of Scope

This skill does not authorize product-policy changes, new API contracts, dependency installation, application migrations, backend/security implementation, Customer Support product decisions, or changes to public pages/styles. Obtain explicit task authorization for such work and use the owning project authority.
