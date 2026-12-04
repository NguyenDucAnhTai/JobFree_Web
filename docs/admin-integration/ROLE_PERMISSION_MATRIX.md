# Role and Permission Matrix

## Backend-confirmed role identifiers

Evidence: Backend `src/JobFreeAdmin.Domain/Constants/Roles.cs` at `dfd64eaa750fe77bac4101f3a66c41ded24481b0` defines exactly `staff`, `admin_system`, `admin_data`.

| Role | Backend grant set | Portal target | Evidence/status |
|---|---|---|---|
| `admin_system` | All 23 entries in `Capabilities.All` | Shared Admin Portal; System capability areas | Confirmed in `Capabilities.cs`; actual endpoint checks still govern. |
| `admin_data` | `operations.dashboard.read`, `analytics_export.governed` | Same Shared Admin Portal; analytics/export capability areas | Confirmed in `Capabilities.cs`; no unrestricted access implied. |
| `staff` | 16 listed grants in `Capabilities.Staff` | Dedicated Staff Portal | Confirmed in source; FE currently uses a separate `CUSTOMER_SUPPORT` role instead. |

## Matrix summary

The source declares 23 capabilities. `AdminSystem` gets all 23; `AdminData` gets 2; `Staff` gets 16. These are static source grants; verify seed/database effective grants and principal-specific scopes before treating them as runtime authority. The only registered business routes audited here require `operations.dashboard.read` through `RequireCapability`; the shared internal route group also requires authenticated live principal. No resource-level route authorization was identified in the inspected route declarations. Do not infer that a capability provides access to every row/resource.

| Capability category | Actual current behavior | Status |
|---|---|---|
| Dashboard read | Required by all 8 business routes | CONFIRMED in endpoint declarations |
| Governed analytics export | In role grant list; no matching route in audited current source | CONTRACT/IMPLEMENTATION GAP |
| Operational/financial/IAM grants | Present in capability registry and Staff/AdminSystem grant sets; endpoints absent from audited `develop` except dashboard/realtime | GRANT DOES NOT PROVE ENDPOINT ACCESS |
| Customer support role | FE role exists, no matching Backend role constant | UNRESOLVED / deny until aligned |

No capability is invented in this Phase 00 audit. See `CAPABILITY_ACCESS_MATRIX.csv` for endpoint and capability rows and `AUTHORIZATION_ARCHITECTURE.md` for fail-closed rules.

## P00 R4 replacement snapshot update (current)

The former statement that only eight business routes were registered is historical for the superseded Backend checkout. The replacement snapshot registers 157 contract IDs. Static role/capability constants remain 3 roles and 23 capabilities with grant sets 23 (`admin_system`), 2 (`admin_data`), and 16 (`staff`); active assignments and revoked grants are resolved from Admin DB per request through `PrincipalRepository`, not trusted JWT role/capability claims. Runtime grants remain NOT_TESTED.

`AUTH-002` is now source-registered and inspected: authenticated active principal only, no additional capability; response resolves roles/capabilities from the current principal snapshot. Case is the only resource scope verified in this revision: seven routes require `support.case.manage`; list/detail/events are self-assignment scoped for eligible non-`admin_system` principals and unrestricted across Cases only for `admin_system`. Writes apply service-level visibility and command checks. These Case rules must not be generalized to other modules. See the R4 rows in `CAPABILITY_ACCESS_MATRIX.csv`; runtime status remains NOT_TESTED.

## P00-02 R1 verification update

The audited Backend commit `dfd64eaa750fe77bac4101f3a66c41ded24481b0` confirms the three role identifiers and the 23 capability keys in source. `AdminSeed` maps `staff` to 16 static grants, `admin_system` to all 23 and `admin_data` to 2 (`operations.dashboard.read`, `analytics_export.governed`). `PrincipalRepository` reads current active role assignments and non-revoked role-capability grants from Admin DB on principal load; the static seed list is not proof of any particular production database state.

`roles[]` is structurally multi-valued. No exactly-one-role or cross-portal exclusion was found in the inspected repository/configuration. Do not pick the first role or automatically select the most privileged portal. The Staff/Admin combination policy and portal-selection UX require Product Owner decisions. Roles determine portal membership only after that policy is approved; effective capabilities drive route, module, action and navigation access. Resource scope remains separate.

## P00-02 R2 backend baseline

The refreshed baseline is still `dfd64eaa750fe77bac4101f3a66c41ded24481b0` (`develop` = fetched `origin/develop`). Static source continues to declare `staff`, `admin_system`, and `admin_data` and their 16/23/2 grant sets. `InternalJwtEvents` loads the principal on each authenticated request; `PrincipalRepository` aggregates active role assignments and non-revoked capabilities. This confirms source resolution, not production database contents or runtime effective grants. AUTH-002 remains contract-only, so the FE has no verified response carrying these arrays.

`support.case.manage` is granted statically to Staff and Admin System, but the refreshed source has no Case endpoint/service. Admin Data's static grant set excludes it. None of these grants establish row-level Case access; the only Case query is the dashboard aggregate in `AdminCaseRepository.cs:25-37`.

## Phase 03B R0 Identity Review capability evidence

The current extracted `jobfree-admin-develop` snapshot lists `verification.review` in the capability catalog and static default grants for `staff` and `admin_system`; `admin_data` defaults do not include it. These are seed/reference grants only. Prepared Frontend navigation and route guards do not infer permissions from these mappings: they require `verification.review` in the current validated AUTH-002 context. Backend route declarations independently require the same capability for IDR-001, IDR-002 and IDR-003. Effective runtime grants and deployment behavior were not checked.

`AdminAccountUpdateRequestValidator.cs` currently accepts 1–3 distinct known roles. This conflicts with the product/session policy enforced by the Frontend schema (exactly one supported role). Frontend validation remains unchanged and fail-closed; no portal selection or multi-role behavior was introduced. Resolve this policy mismatch with the Backend/product owner before changing auth behavior.
