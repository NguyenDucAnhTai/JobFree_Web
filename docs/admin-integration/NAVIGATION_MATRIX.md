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

## P00-02 R1 authorization source

After Supabase sign-in, navigation is to be derived from Backend AUTH-002 effective capabilities, not Supabase metadata, decoded JWT role claims or persisted permission data. AUTH-002 is defined in the Backend contract but absent from the audited Backend source commit; therefore no protected navigation may be considered production-authorized from this audit alone. Missing/failed context must fail closed. Multi-role portal selection is an explicit Product Owner dependency; do not select the first role or automatically prefer `admin_system`.

R2 fetched the expected Backend `origin/develop` and confirmed it is unchanged at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`; AUTH-002 remains contract-only after current-source and reachable-history searches. The Frontend router constant table currently contains all referenced portal/auth/forbidden groups (`src/routes/router.const.ts:1-38`), so the former R0 static route-constant blocker is not reproduced. This does not validate production permission discovery or navigation authorization.
