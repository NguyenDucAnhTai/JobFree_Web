# Phase 03B — Identity Review Portal and Capability Integration

**Program:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2`
**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P03B`
**Revision:** R0
**State:** `REVIEW_REQUIRED / PARTIAL`
**Auto-advance:** Disabled

## Result

Prepared capability-gated Identity Review routes and navigation under the existing Admin System and Staff (`/cskh`) portals. Both routes use the same lazy-loaded unavailable-state page. Admin Data has no Identity Review route or navigation item. No business API request was made and no identity data was retrieved.

## Workspace and Backend source

- Frontend workspace: `JobFree_Web`
- Branch: `feat/admin-auth-rbac-integration`
- HEAD before this task: `97e0caa1103c0f1675f36b79f5995400fbc564c3`
- Working tree was already substantially dirty, including Admin routes/layouts, Auth, dependency manifests and Phase 03A documents. Those changes were preserved; there are no staged, committed or pushed changes from this task.
- Backend source inspected read-only: `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`. It has no `.git` metadata. The task supplied archive comment `7b319357f25add155a76af4ec9d86148eb2ca99a`, but the extracted folder cannot be independently bound to that archive. No Backend HEAD is claimed.
- Current Identity Review OpenAPI SHA-256: `EDD73FD3BDC7120BEAE73BB4C35A4B69EC37D9F6F93E343667B55E8285D47A2A`.
- Backend route source SHA-256: `6F9850DCBF65E983139AE8F88A01B748E797B9A109E765839428E8819040CEFD` (`IdentityReviewEndpoints.cs`). Service SHA-256: `98E6A1BC784FF6F0999B1E02DC33D0EDFA58F508C225CAB66F2A6E7DE82F9C95` (`IdentityReviewService.cs`).
- Read-only route inventory found 161 unique named Backend endpoint IDs. The Frontend registries now contain 184 unique IDs. Reconciliation remains incomplete: 36 Frontend IDs are not named in the current Backend endpoint tree, while 13 Backend IDs remain absent from the Frontend inventory: BNR-001–004, PRM-001, WDR-001–008. This checkpoint adds the three requested IDR records only; it does not reconcile the other changed modules.

## Backend contract and source findings

| ID | Contract/source | Status in this checkpoint |
|---|---|---|
| IDR-001 | `GET /v1/internal/identity-reviews`; masked list; status/role filters; opaque cursor and limit 1–100; response has `items` and `nextCursor`. | Contract defined and route registered/source inspected; runtime not tested; Frontend business integration not started. |
| IDR-002 | `POST /{submissionId}/reveal`; reason required; sensitive response; `Cache-Control: no-store`; audit before downstream command. | Contract defined and route registered/source inspected; no reveal request made; runtime not tested. |
| IDR-003 | `POST /{submissionId}/decision`; UUID `Idempotency-Key`; approve/reject; rejection reason required; conflict handling; Backend supplies expected pending status. | Contract defined and route registered/source inspected; no decision request made; runtime not tested. |

All three endpoint declarations require `verification.review`. Static default grants include `admin_system` and `staff`; `admin_data` is absent from the default grant set. These are source defaults, not evidence of active runtime grants. The Frontend reads only the verified AUTH-002 capability context; Backend remains the final enforcement authority. The service communicates downstream through Backend services/RabbitMQ; the Frontend does not connect to RabbitMQ or Client Backend.

`AdminAccountUpdateRequestValidator.cs` accepts 1–3 distinct known roles. This conflicts with the Frontend's current exactly-one-role AUTH-002 schema and previously confirmed product policy. Frontend validation remains fail-closed; this task adds no portal switching or multi-role selection.

## Implementation

- `src/routes/router.const.ts`: added stable Identity Review route constants for Admin System and Staff.
- `src/routes/admin-system/AdminSystem.route.tsx` and `src/routes/customer-support/CustomerSupport.route.tsx`: added child routes beneath existing authentication, role guards and layouts. Both route definitions lazy-load the same feature module and add the `verification.review` route guard.
- `src/routes/guard/RoleGuard.route.tsx` and `src/routes/guard/role-guard.util.ts`: added optional capability requirements. In-progress authorization remains a loading state; unverified sessions go to login; wrong-portal and missing-capability users are returned to their own dashboard.
- `src/layouts/internal/internal-menu.model.ts`, `AdminConsole.layout.tsx`, and `Internal.layout.tsx`: capability-filtered navigation based on the current, non-expired verified AUTH-002 user. Static role defaults are not consulted. Admin Data menu remains unchanged and has no IDR item.
- `src/layouts/internal/AdminSystem.menu.ts` and `CustomerSupport.menu.ts`: added `Xác minh danh tính` using the existing Lucide `ShieldCheck` icon and the exact required capability.
- `src/features/identity-review/IdentityReviewUnavailable.page.tsx`: one shared truthful unavailable state; no mock rows, data fetch, reveal, decision or persistence.
- Focused Node tests cover Admin System/Staff allow, Admin Data wrong portal, absent/revoked capability, unauthenticated/expired context, verification-in-progress, no-capability legacy route behavior and menu filtering.

No Authentication implementation, Auth Store, AUTH-002 schema, Supabase lifecycle, Public code, Backend source, database, dependency manifest, or Admin Data route was changed by this checkpoint. Existing `AdminConsoleLayout` production wiring was already present in the dirty working tree; this task made no shell migration. Staff remains on its existing separate `InternalLayout`.

## Authentication and ownership

- Authentication implementation preserved: **PASS**; no auth source was changed.
- Authentication runtime: **USER_VERIFIED** by the user; not independently verified by Codex in this run.
- Portal route/menu additions are explicitly in this task's scope. No broader production shell migration was performed. The unresolved Phase 03A visual acceptance state remains unchanged.

## Validation

| Check | Result |
|---|---|
| Focused capability/guard tests | PASS — 7/7 |
| Full Node regression suite (`node --experimental-strip-types --test --test-concurrency=1`) | PASS — 94/94 (86 previous baseline + 8 focused tests) |
| `npm run build` | PASS — TypeScript plus Landing and Admin Vite builds. Existing Vite native-loader and large-chunk warnings remain. |
| Targeted ESLint on changed frontend source/tests | PASS |
| `npm run lint` | FAIL — 11 existing errors in seven legacy `src/admin/**` files; no changed-file lint errors. |
| `npm ls --depth=0` | PASS — exit 0; no dependency changes in this checkpoint. |
| `npm audit --json` | BLOCKED — npm registry DNS `ENOTFOUND registry.npmjs.org`; no audit result obtained. |
| `git diff --check` | PASS — only line-ending conversion warnings. |
| Live API, browser route navigation, login, and deployed grants | NOT_RUN — no live API/auth testing was authorized or needed for this route-preparation checkpoint. |

## Acceptance criteria

| AC | Result | Evidence |
|---|---|---|
| AC01 workspace and Backend snapshot identified | PASS WITH LIMITATION | Workspace/branch/HEAD and extracted source path recorded; archive match unavailable without metadata. |
| AC02 Authentication preserved | PASS | Auth Store, schema, Supabase and auth lifecycle untouched. |
| AC03 user runtime confirmation accurate | PASS | Labeled `USER_VERIFIED`, not Codex verified. |
| AC04 Backend multiple-role conflict recorded | PASS | Validator accepts 1–3 roles; Frontend exact-one policy preserved. |
| AC05 portal architecture preserved | PASS | Existing Admin System/Data shell preserved; Staff `InternalLayout` retained; no migration. |
| AC06 navigation uses verified capabilities | PASS | Current AUTH-002 principal capability filter; no role-to-capability grant mapping. |
| AC07 authorized Admin System route prepared | PASS | `/admin-system/identity-reviews` role + capability guarded. |
| AC08 authorized Staff route prepared | PASS | `/cskh/identity-reviews` role + capability guarded; existing FE role maps Backend `staff`. |
| AC09 unauthorized route access denied | PASS — UNIT-VERIFIED | Guard decisions deny unverified, wrong-portal and missing-capability contexts. Browser navigation not run. |
| AC10 no duplicate business module | PASS | Both routes lazy-load one shared feature page; no business service added. |
| AC11 JobFree UI design preserved | PASS — SOURCE | Reuses existing Admin page components/theme; no redesign. Visual browser inspection not run. |
| AC12 contract documented | PASS | IDR-001–003 recorded in both API registries with runtime status NOT_TESTED. |
| AC13 no sensitive data retrieved | PASS | No live calls or identity records. |
| AC14 regression suite | PASS | 94/94. |
| AC15 build/lint results recorded | PASS WITH BASELINE LINT DEBT | Build and targeted lint pass; full lint has 11 legacy errors. |
| AC16 no unauthorized changes | PASS | No Backend/Public/Auth/dependency/shell migration changes. Existing unrelated working-tree state preserved. |
| AC17 Phase 07A remains unstarted | PASS | No queue API or review business UI implemented. |

One intermediate parallel full-suite run reported 92/93; the failure did not reproduce. A following full rerun and the final serialized run both passed. The intermediate failure summary was truncated in the terminal, so its test name could not be recovered.

## Remaining findings and gates

1. **Review required:** independent review of the new route/capability integration and API inventory additions.
2. **Backend snapshot identity:** archive comment cannot be verified against the extracted folder; retain source hashes and do not fabricate a commit.
3. **Inventory reconciliation:** 36 Frontend-only and 13 Backend-only endpoint IDs remain. A separate bounded inventory reconciliation is required before asserting whole-catalog completeness.
4. **Role policy conflict:** Backend account validator allows multiple roles; Frontend remains exactly-one and fail-closed. Backend/Product owner decision is required before any auth policy change.
5. **Runtime security:** deployed capability assignments, Browser behavior, backend resource scope and endpoint availability remain unverified.
6. **Audit:** dependency audit unavailable due registry DNS.
7. **Phase 03A visual acceptance:** remains pending as before.

## Phase handoff

`PHASE_07A_STATUS: NOT_STARTED`

Suggested next checkpoint after independent review: Phase 07A.1 queue contract implementation, with a fresh source/contract and runtime readiness check. Do not implement reveal or decision flows in this checkpoint. Request independent review and stop here.
