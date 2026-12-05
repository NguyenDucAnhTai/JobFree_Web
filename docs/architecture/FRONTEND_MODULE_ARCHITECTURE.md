# Frontend Module Architecture

## Purpose

Admin business modules are owned under `src/pages/{portal}/{module}`. Pages compose portal-specific screens; shared business workflows live under `src/pages/shared/{module}` and are consumed through thin portal page entry points. Public, Landing, Auth, Core, and the legacy `src/admin` application remain in their current locations unless separately authorized.

## Folder structure

```text
src/
├── api/admin/                         # shared transport and API contract schemas
├── components/admin/                  # reusable Admin composition
├── components/ui/                     # shared UI primitives
├── models/                            # cross-module domain types
├── pages/
│   ├── admin-system/{module}/         # Admin System pages and owned module layers
│   ├── admin-data/{module}/           # Admin Data pages and owned module layers
│   ├── customer-support/{module}/     # Customer Support portal entry points
│   ├── shared/{module}/               # shared business workflow implementation
│   ├── auth/                           # authentication pages
│   └── public/                         # public website pages
├── services/admin/                    # shared business API calls
├── routes/                            # route registration and guards
├── layouts/                           # portal layouts
├── stores/                            # application state
└── utils/                              # cross-module helpers
```

Create only folders needed by an implemented module. Do not create empty future modules or move all of `src/features` mechanically.

## Module ownership and naming

Each business module belongs to its owning portal under `src/pages/{portal}/{module}`. Use `components/`, `models/`, `schemas/`, `services/`, and `usecases/` only when the module has that responsibility. Page files use `PascalCase.page.tsx`; components use `PascalCase.tsx`; models and schemas use kebab-case with `.model.ts` and `.schema.ts`; services use `.service.ts`; use cases use camelCase with `.usecase.ts`; barrels use `index.ts`.

Use the configured `@/` alias for source imports. Keep API contract types derived from their Zod schemas where practical; do not create duplicate types for the same wire data.

## Responsibility and dependency direction

```text
Route + guard
  → Portal page entry
  → Module Page
  → Use case
  → Module service (only when module mapping/orchestration is useful)
  → Shared Admin API service
  → Shared Admin API client
```

- **Page:** layout, screen state, async states, filters, pagination, and dialogs.
- **Component:** module-specific UI; no HTTP transport.
- **Model:** types and view models; no React or requests.
- **Schema:** form/use-case validation and API contract validation at the owning boundary.
- **Global Admin API service:** named business API functions and official Backend API IDs in comments. It validates wire input/response and calls only `src/api/admin/` transport.
- **Module service:** module-specific mapping or composition; do not add a pass-through layer without a module responsibility.
- **Use case:** one user-visible operation or workflow; coordinates module behavior and does not contain JSX.
- **Shared Admin components:** reusable presentation only; they do not own feature fetching or permissions.

Dependencies point inward from pages to module services/use cases and global services, and from global services to API transport/contracts. Global services must never import from `src/pages`, components, or portal layouts. API and model code must not import React. Avoid circular dependencies and do not duplicate shared modules for each portal.

## Global API services and API IDs

`src/services/admin/` contains only business services that are implemented. Each HTTP operation has a domain-named function and a nearby comment identifying the official API ID. All requests use the configured shared `adminApi`/`AdminApiClient`; do not create a second Axios instance, fetch path, token provider, or error system.

| API ID | Global function | Service |
| --- | --- | --- |
| USR-001 | `getUsers` | `src/services/admin/user.service.ts` |
| USR-002 | `getUserDetail` | `src/services/admin/user.service.ts` |
| USR-003 | `transitionUserStatus` | `src/services/admin/user.service.ts` |
| IDR-001 | `getIdentityReviews` | `src/services/admin/identity-review.service.ts` |
| IDR-002 | `revealIdentityReview` | `src/services/admin/identity-review.service.ts` |
| IDR-003 | `decideIdentityReview` | `src/services/admin/identity-review.service.ts` |

Shared wire schemas and schema-derived types live under `src/api/admin/contracts/`, so the global service layer does not depend on portal modules. Add service functions for other Backend modules only when their Frontend module is authorized and implemented; never infer an API ID from a route name.

## Module services and use cases

Module services are optional. Add one when the module needs to map shared API data into a module view model, combine operations, or apply module-specific orchestration. Use cases name the action called by a page and keep workflow decisions out of JSX. Do not create classes, repositories, dependency-injection frameworks, or redundant wrappers.

Example User Management flow:

```text
UserManagement.page.tsx
  → getUsersUseCase
  → listUsersService
  → getUsers (USR-001)
  → adminApi.request
```

The same pattern is used for detail (USR-002) and status transition (USR-003). Identity Review uses one shared module implementation and separate Admin System / Customer Support page entry files, which preserve their own guarded routes and layouts.

## Cross-portal sharing

Use `src/pages/shared/{module}` for business behavior and domain UI shared by multiple portals. Each portal keeps a small page entry file under its own page directory and retains its own route, guard, menu, and layout. Do not copy the shared workflow, weaken authorization, or infer portal access from a menu item. Server authorization remains authoritative.

## Current module examples

- `src/pages/admin-system/user-management/` owns the Admin System user page, detail/status dialogs, form schema, module use cases, and view labels.
- `src/pages/shared/identity-review/` owns the shared queue, reveal/decision dialog, privacy lifecycle helpers, schemas, module service, and use cases.
- `src/pages/admin-system/identity-review/` and `src/pages/customer-support/identity-review/` expose the same shared page to their existing guarded portal routes.

Preserve request cancellation, response validation, capability checks, masked PII, reveal expiry, decision confirmation, expected versions, idempotency, and existing error behavior when moving or reorganizing code.
