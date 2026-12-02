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
