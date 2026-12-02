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
