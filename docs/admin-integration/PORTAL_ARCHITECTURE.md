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

The target permission source is AUTH-002 (`GET /v1/internal/session-context`) after Supabase authentication. Its contract returns role and capability arrays. The audited Backend source commit has no corresponding route/DTO/service, so both Shared Admin and Staff portal entry remain contract targets rather than implementation-ready authentication behavior. Keep current FE role mismatches visible; do not map `CUSTOMER_SUPPORT` to `staff` without approval.

The Backend model/repository can represent and return multiple roles, but cross-portal assignment policy and portal selection are unresolved. Do not choose the first role or prioritize a role by privilege. Product Owner must decide whether a user with both Admin and Staff roles may enter both portals and how they select one. Capabilities returned by AUTH-002 drive navigation and action visibility; backend route checks and resource-level authorization remain the security boundary.

## P00-02 R2 baseline refresh

R2 fetched `origin/develop`; it remains equal to local `develop` at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`. The source still has no AUTH-002 route/DTO/service or Case API. The Frontend inventory still shows separate legacy/new trees and no dedicated verified Staff portal. The approved target architecture remains a migration goal, not current runtime behavior; no portal migration began.

## R3 readiness boundary

The target remains one shared Admin Portal for `admin_system` and `admin_data`, plus a dedicated Staff Portal. Shared authentication, authorization, transport, types, services, query/mutation logic, validation and UI primitives must not duplicate domain modules. Add future roles/capabilities through server-owned grants and capability-gated navigation/routes/actions; do not create role-specific copies of business modules. Cross-portal multi-role selection remains an explicit Product decision; no priority/automatic selection is inferred. This is target architecture, not current implementation. Portal migration depends on Phase 02 authority/session behavior and compatibility-route acceptance.
