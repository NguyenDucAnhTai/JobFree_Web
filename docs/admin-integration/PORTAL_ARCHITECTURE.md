# Portal Architecture

## Current implementation evidence

- Main Vite application (`src/App.tsx`) mounts public routes plus separate `AdminSystemRoute`, `AdminDataRoute`, and `CustomerSupportRoute`.
- A second Admin entry (`src/admin/AdminApp.tsx`, `src/admin/main.tsx`) has a broad legacy `/admin` console, `/data` analytics layout, redirect aliases, and wildcard redirect. Package scripts expose distinct Admin/public builds; confirm actual deployment wiring in later phase.
- The newer routes share `InternalLayout` but each route file supplies a separate menu. Access is guarded by `AuthGuard` and exact role-name `RoleGuard`.
- Legacy `AdminApp` uses a different `AdminAuthProvider` backed by `mockUsers`; its nested routes have no route-level capability/role guard.
- There is no dedicated Staff Portal route/layout found in the audited route trees. `CustomerSupportRoute` uses `CUSTOMER_SUPPORT`, which does not match Backend `staff`.

## Approved target

One shared Admin Portal shell for `admin_system` and `admin_data`: one layout, sidebar/header/breadcrumb, route registry, permission-aware navigation and action gates. A role determines portal membership/default landing only when product rules require it; capabilities control each module/action; backend remains the enforcement point. Admin Data is a capability-limited set of modules in this shell, not a separate application.

Provide a distinct Staff shell and route namespace for `staff`, with staff-specific work queues and resource-scoped presentation. Reuse business services, typed DTOs, table/form/dialog primitives and authorization helpers; do not copy the full Admin shell or duplicate the business logic. Current Customer Support screens may be candidates for Staff presentation, but role/route mapping requires product approval and must not be silently renamed.

## Migration boundary

Keep existing URLs working through explicit redirects or compatibility routes after route inventory and direct-load tests. Do not mount both entry trees ambiguously. Keep `src/pages/public` and public route/layout styles isolated. Consolidation should replace duplicated shells incrementally after Phase 02; avoid a micro-frontend or dependency migration.

## Scalability

Backend defines three fixed roles and a capability vocabulary. Add future roles by server-owned grants and capability checks, not scattered role strings or FE defaults. Unknown role/capability, missing context or failed lookup denies privileged access. Resource scope is a separate policy input and must be enforced per endpoint, not inferred from portal membership.

## P00-02 R1 multi-role and permission discovery

Historical P00 finding, superseded by replacement Backend source and Phase 02 R3: AUTH-002 exists in the replacement source, and Frontend maps the confirmed `staff` role to the existing `CUSTOMER_SUPPORT` route. Live behavior remains unverified.

Historical source discrepancy: the Backend model/repository can represent and return multiple roles. Current user policy confirms exactly one role; portal selection and switching are not supported. The Frontend fails closed on multiple roles. Backend single-role enforcement remains unresolved and is not represented as a product decision. Capabilities returned by AUTH-002 drive the Frontend display; Backend route/resource authorization remains the security boundary.

## P00-02 R2 baseline refresh

R2 fetched `origin/develop`; it remains equal to local `develop` at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`. The source still has no AUTH-002 route/DTO/service or Case API. The Frontend inventory still shows separate legacy/new trees and no dedicated verified Staff portal. The approved target architecture remains a migration goal, not current runtime behavior; no portal migration began.

## R3 readiness boundary

The target remains one shared Admin Portal for `admin_system` and `admin_data`, plus a dedicated Staff Portal. Shared authentication, authorization, transport, types, services, query/mutation logic, validation and UI primitives must not duplicate domain modules. Add future roles/capabilities through server-owned grants and capability-gated navigation/routes/actions; do not create role-specific copies of business modules. Single-role policy is confirmed; cross-portal selection and switching are not supported. Backend enforcement is still an implementation discrepancy. Portal migration depends on Phase 02 review/runtime evidence and compatibility-route acceptance.

## Phase 03A presentation foundation

The current reusable UI home is `src/components/ui` for source-owned primitives and `src/components/admin` for Admin-only composition. The two route-routed dashboard pages consume `AdminPage`, `AdminPageHeader`, and `AdminAsyncState`; their existing `AuthGuard` and role guards are unchanged. `AdminNavigation` only renders supplied internal links and has no permission evaluator. Phase 03A does not compose a production sidebar/header shell, select a Portal, or change route ownership. The separate `src/admin/AdminApp.tsx` tree is not imported by the current `index.html` entry (`src/main.tsx`) or current `vite.config.ts`; its demo auth remains legacy source and is not reused or expanded here. Confirm any future deployment entry-point migration under Phase 03B ownership review.

### Phase 03A R1 presentation-only shell

`src/components/admin/AdminShell.tsx` now provides a reusable shell composition which receives navigation groups, account labels, breadcrumb items, logout callback/pending state, and page content through props. It supplies expanded/collapsed desktop navigation and a native mobile navigation dialog. It imports no auth store, API client, role/capability policy, or domain pages. Its caller is responsible for supplying already-authorized navigation as a display decision; server authorization and existing guards remain the enforcement boundary.

The shell has **no production route consumer** in R1. The current `InternalLayout` and its logout/auth wiring remain untouched because Admin owner approval for migration is not present in the task evidence. Admin System and Admin Data can adopt the same shell in a later approved migration; a Staff surface must compose its own portal/navigation and may reuse these primitives without inheriting Admin routes or authorization. The currently audited source still has Customer Support mapped to the `staff` role rather than an independently established Staff portal; this task does not resolve that ownership/product boundary.

## Phase 02 R2 authentication checkpoint

The role-routed Admin portals now consume an AUTH-002-verified principal through `src/stores/auth.store.ts`. The current Frontend accepts exactly one supported Backend role and fails closed on zero, multiple, or unknown roles. Single-role policy is confirmed; portal selection/switching are not supported. Backend source can represent multiple roles, so source enforcement remains unresolved. Capability values are supplied by AUTH-002 and are not inferred from JWT claims. Supabase root configuration now passes shape validation; Render health GET timeout leaves live login and portal redirects unverified.

## Phase 03B R0 route and capability integration

- Admin System and Admin Data continue to use the existing `AdminConsoleLayout`; Customer Support continues to use its existing separate `InternalLayout`. This checkpoint makes no shell migration.
- AUTH-002 maps Backend `staff` to the existing Frontend `CUSTOMER_SUPPORT` portal role. The mapping was preserved; it does not grant a capability. Portal membership and feature capability are checked separately.
- Identity Review is registered at `/admin-system/identity-reviews` and `/cskh/identity-reviews`. Portal page entries lazy-load one shared implementation from `src/pages/shared/identity-review/`; both child routes retain their portal role and `verification.review` guards. Backend authorization remains authoritative.
- Sidebar entries are shown only while AUTH-002 authorization is current and the capability is present. Admin Data receives no Identity Review link or route. Capability is never inferred from role or seed defaults.
- The shared page reports that the list is not yet implemented. It makes no API calls and displays no records. The legacy `/admin` tree is untouched.

## Admin module structure checkpoint

User Management is owned by `src/pages/admin-system/user-management/`. Identity Review has portal entries under `src/pages/admin-system/identity-review/` and `src/pages/customer-support/identity-review/`, with its single shared implementation under `src/pages/shared/identity-review/`. The global USR and IDR HTTP operations live under `src/services/admin/`; their wire schemas/types live under `src/api/admin/contracts/`; requests continue through the shared Admin API client. The separate `src/features/public/` and `src/features/landing/` ownership areas and legacy `src/admin/` entry remain unchanged.
