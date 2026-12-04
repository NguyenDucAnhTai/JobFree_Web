# Navigation Matrix

| Current tree | Route/pattern | Guard | Target navigation | Findings |
|---|---|---|---|---|
| Main app Admin System | `ROUTER_URL.ADMIN_SYSTEM.ROOT` → dashboard | AuthGuard + `RoleGuard(ADMIN_SYSTEM)` | Shared Admin shell; capability-filtered nav | Currently role-only. |
| Main app Admin Data | `ROUTER_URL.ADMIN_DATA.ROOT` → dashboard | AuthGuard + `RoleGuard(ADMIN_DATA)` | Same shared Admin shell | Separate menu/layout configuration today. |
| Main app Customer Support | customer-support root → dashboard | AuthGuard + `RoleGuard(CUSTOMER_SUPPORT)` | Dedicated Staff shell candidate | FE role not a Backend role; BLOCKED pending decision. |
| Legacy AdminApp | `/admin` plus operations, users, verification, finance, catalog, IAM, audit | Provider only; no nested guards | Compatibility routes into shared shell | Mock-auth and no per-route capability protection. |
| Legacy Admin Data | `/data`; aliases `/analytics`, `/admin-data` | Provider only | Shared Admin analytics routes | Views nested in separate layout today. |
| Public app | `/`, public routes | Public routes | unchanged | Out of integration scope. |

Required navigation behavior: route and menu must derive from authoritative capability context; denied deep links render a clear forbidden state, never redirect to privileged content. Preserve direct loads, back/forward and refresh. Session expiry returns to login with safe return path; unknown paths use an explicit not-found route. Avoid automatic fallback to `/admin` as an access bypass. Use stable route IDs and aliases during a separately approved migration.

## Phase 02 R2 auth integration status

The existing login page now waits for Supabase sign-in and Backend AUTH-002 verification before routing the single supported role to its existing portal. The role guard returns a verified user to their own portal when they open a different role's route. This does not implement capability-level route evaluation for business actions; those still require endpoint-specific Backend authorization. Runtime redirects remain unverified until local Supabase root configuration and Render reachability are fixed.

## P00-02 R1 authorization source

After Supabase sign-in, navigation is derived from Backend AUTH-002, not Supabase metadata, decoded JWT role claims or persisted permission data. AUTH-002 exists in the replacement Backend source and is integrated in the Frontend. Missing/failed context fails closed. Current single-role policy is confirmed; portal selection/switching are not supported. Backend source enforcement remains unresolved. Live protected navigation is not runtime-verified.

R2 fetched the expected Backend `origin/develop` and confirmed it is unchanged at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`; AUTH-002 remains contract-only after current-source and reachable-history searches. The Frontend router constant table currently contains all referenced portal/auth/forbidden groups (`src/routes/router.const.ts:1-38`), so the former R0 static route-constant blocker is not reproduced. This does not validate production permission discovery or navigation authorization.

## Phase 03B R0 Identity Review navigation

| Portal | Route | Portal guard | Capability guard | Navigation | Content |
|---|---|---|---|---|---|
| Admin System | `/admin-system/identity-reviews` | `AuthGuard` + `RoleGuard(ADMIN_SYSTEM)` | `verification.review` | Capability-filtered `Xác minh danh tính` | Shared unavailable state; no API call |
| Staff (`CUSTOMER_SUPPORT` FE mapping) | `/cskh/identity-reviews` | `AuthGuard` + `RoleGuard(CUSTOMER_SUPPORT)` | `verification.review` | Capability-filtered `Xác minh danh tính` | Same shared unavailable state |
| Admin Data | No Identity Review route | Existing `ADMIN_DATA` guard | N/A | No Identity Review link | Not exposed |

An unverified/expired session cannot enter the child route. A verified user without the capability is returned to their own portal dashboard. Navigation uses the current AUTH-002 capability array; Backend remains the final access boundary. This supersedes the earlier role-only navigation finding for these two prepared routes only; other routes retain their existing policies.
