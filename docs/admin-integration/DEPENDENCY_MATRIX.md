# Dependency Matrix

| Work | Depends on | Blocking condition | Safe parallel work |
|---|---|---|---|
| Phase 01 API foundation | Existing clients/build split; Backend API Contract is the approved primary integration specification | Generic Admin transport implemented; official contract file/Backend clone unavailable in this execution workspace, so exact envelope/error/date/money mappings remain open | Review `phases/PHASE_01_REPORT.md`; provide accessible contract before endpoint DTO or business integration. |

## R4 current override

The Phase 01 row above is historical R0 context. The replacement snapshot and `docs/API-CONTRACT_v2.md` are now accessible. Phase 01 R1 implements shared envelope/pagination, Problem Details and exact string money primitives; full endpoint DTOs remain phase-owned and ungenerated. Backend source has 157 route registrations, but runtime and feature integration remain unverified. AUTH-002 source exists; Phase 02 still depends on an approved Frontend session/token lifecycle, verified runtime, and explicit multi-role portal-selection decision. The Admin owner was not separately identified/approved in the task input; the user's explicit implementation authorization is recorded in the Phase 01 report and does not imply broader product policy approval.
| Phase 02 auth/RBAC/scope | Backend JWT/session implementation; approved permission discovery; FE auth store | No session context route in audited source; role mismatch | Threat model and test cases. |
| Phase 03 portal shells | Phase 02 principal/capability model; route compatibility decision | Current two FE trees; no Staff portal | Shell/navigation design and route inventory. |
| Phase 04 dashboard | AN-020…025 routes/services and dashboard DTO parity | Runtime/source dependency readiness not verified; FE API call not confirmed | DTO mapping and isolated UI fixtures. |
| Phases 05–10 operational/catalog/finance | Phase 01/02/03; corresponding Backend endpoints and state contracts | Endpoint implementation absent in audited `develop` for most IDs | Backend endpoint delivery and FE acceptance design can proceed independently with owner coordination. |
| Phase 11 analytics | Shared shell/auth; analytics endpoints; data source/money semantics | FE mock-backed; current backend has system dashboard subset only | View inventory and query contract reconciliation. |
| Phase 12 exports | Auth/scope, export contract, audit/download controls | No EX route in current source | Security and lifecycle design. |
| Phase 13 IAM/config | Authz foundation, fixed role policy, version/approval contracts | Dynamic role behavior conflicts with fixed backend roles | Review capability grants and approval rules. |
| Phase 14 audit/realtime | Phase 02; replay contract; audit endpoints | Only RT-001/002 present, known replay/capability note; AUD absent | RT contract/tests; backend audit route work. |
| Phase 15–17 | All prior feature phases | Coverage/security/runtime prerequisites | Test design can start early; release gate only after all evidence. |

No dependency on unrelated endpoint should block otherwise independent features. No live external services were required for this source-only audit.

## P00-02 R1 authorization dependencies

| Dependency | Evidence/status | Owner / gate |
|---|---|---|
| AUTH-002 implementation | Contract exists; route, DTO and service absent from audited Backend source commit. `CONTRACT_ONLY`. | Backend/Auth owner; resolve before Phase 02 auth integration. |
| Effective RBAC | Roles, capability registry, seed map and per-request DB resolution exist in source; live DB grants not checked. | Backend/Data owner; runtime verification in an approved non-production environment. |
| Multi-role portal policy | Repository supports role arrays; no product selection policy verified. Older contract ordering conflicts with newer decision. | Product Owner; decide before Phase 02/03. |
| Resource scopes | Case assigned-principal field exists but no Case API/service enforcement found; other modules unverified. | Backend/Product/Security; per-module evidence before each feature phase. |
| Session lifecycle | Source validates live session/principal/grants; global sign-out, refresh-family revocation and MFA/re-auth remain unverified. | Backend/Auth/Security; clarify before Phase 02 protected operations. |

These are unresolved dependencies, not authorization to start Phase 01 or Phase 02.

## R2 refreshed evidence

The Backend worktree is clean on `develop`; expected `origin` is correct; fetch succeeded and local/upstream remain equal at `dfd64eaa750fe77bac4101f3a66c41ded24481b0`. No fast-forward was needed. Current `src` and locally reachable Git history do not contain AUTH-002 or CaseService. The clarification may identify an unpublished commit/other branch; Backend owner must provide/publish that source before the integration gate can be closed. Case APIs remain contract-only, so assigned Staff access and Admin System record access are not source-verified.

Explicit open questions:

| Question | Evidence/state | Required owner / phase dependency |
|---|---|---|
| AUTH-Q01: Can a principal hold multiple roles? | Backend repository returns role arrays and model permits multiple distinct assignments; production assignment constraints not runtime-verified. | Backend/Auth confirms constraints; Phase 02. |
| AUTH-Q02: How does a principal with Admin and Staff roles select a portal? | No source policy verified; older contract ordering is superseded by P00-02 R1. | Product Owner; before Phase 02/03. |
| AUTH-Q03: What resource scopes apply outside Case? | Not established; Case API/service absent. Dashboard aggregate scope also needs a decision. | Product + Backend per module before its implementation phase. |
| AUTH-Q04: Is auth documentation consistent with AUTH-002? | `admin-auth-keyless.md` and `proposal-role-management.md` not present in the clone; contract says `/login`/`/me` absent and separately defines AUTH-002, while registered source lacks AUTH-002. | Backend/Auth; keep open in Phase 00. |
| AUTH-Q05: What refresh-token-family revocation is guaranteed? | Not established by source inspection or runtime. Backend rejects a session when its auth.sessions row is missing/expired; external revocation propagation not verified. | Backend/Auth; before Phase 02. |
| AUTH-Q06: What MFA/recent-auth rules apply? | Not established in inspected source/contract. | Product + Security + Backend; before sensitive workflows and Phase 02. |

IAM-005/006/011 are contract-only read endpoints and remain assigned to Phase 13; they do not replace AUTH-002.

## R3 readiness split

| Work package | Contract-driven readiness | Live blocker | Owner / gate |
|---|---|---|---|
| Phase 01 generic API foundation | Technically ready for contract-derived transport/types/errors/query/pagination/cancellation and tests; no AUTH-002 runtime required | Family-to-endpoint crosswalk before feature integrations; existing 11 Admin lint errors are scheduled remediation, not Phase 00 fixes | Frontend/API owner; independent P00 review + explicit authorization |
| Phase 02 auth/RBAC planning | Session lifecycle/context types, capability state/guards, fail-closed errors and test-only fixtures can be planned | AUTH-002 route/DTO/runtime; revocation/suspension evidence; Product cross-portal multi-role decision | Backend/Auth + Product/Security; block live enablement |
| Phase 05–14 feature work | Contract-based screen states/tests may be prepared per endpoint | Backend implementations, exact capability/resource scope and runtime evidence by flow; finance additionally needs idempotency, maker/checker and UNKNOWN_RESULT | Owning feature + Backend; approve each phase gate |
| Phase 16 runtime/security | Test scenarios can be specified now | .NET SDK/runtime, safe non-production identity/data, collection/environment and endpoint availability | Backend/QA/Security |

Missing Session Context fails closed in production. Mock fixtures are test-only or explicitly isolated development-only; no silent production fallback or fabricated financial/auth success. See the R3 phase-by-phase acceptance table in `phases/PHASE_00_REPORT.md`.

### R4/R1 current gate

The replacement source and official Backend contract are now accessible; the prior access blocker is historical. Phase 01 R1 shared envelope, pagination, Problem Details and money types are implemented and locally tested. Business endpoint integrations remain gated per module: route registration is not proof of runtime readiness, and 21 contract IDs lack a route in the snapshot. Phase 02 depends on independent review, session lifecycle/token integration, safe runtime fixtures and a Product decision for multi-role portal selection.

### Phase 01 R2 targeted review

Money schemas now require literal `VND`, canonical integer strings and signed/unsigned int64 bounds; malformed input fails through Zod without uncaught `BigInt` conversion errors. Envelope fixtures cover the verified wrapper and both pagination styles without transport unwrapping. Phase 00 R4 is `ACCEPT_WITH_LIMITATIONS`; its runtime, provenance, missing-route and multi-role limits remain open. Session lifecycle and browser/cross-origin behavior remain explicit Phase 02/16 verification dependencies, not R2 implementation.

## Phase 03A dependency decision

The existing compatible dependencies used by the foundation are React 19, Tailwind CSS 4/Vite plugin, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `react-router-dom`, and the Phase 01 Axios/Zod foundation. `src/utils/cn.util.ts` is reused. `@radix-ui/react-slot`, React Hook Form and Sonner are present but unused in this slice. shadcn/ui is source-owned rather than a runtime package. TanStack Table/Query, component-test tooling and Storybook were not adopted; no dependency or lockfile change was made. No install, upgrade, Tailwind migration or shadcn initialization was run. Component-level browser verification remains unavailable in the current test setup.

## Phase 02 R2 dependency decision

Added the user-authorized `@supabase/supabase-js` SDK (`2.120.0`) for Admin authentication. `npm install` changed `package.json` and `package-lock.json` only for the SDK and its dependency graph; current Node `22.23.3` meets the SDK engine requirement. npm reported 22 audit findings (10 moderate, 11 high, 1 critical); no automatic audit fix or unrelated upgrade was applied. Review the dependency tree before deployment.

## Phase 02 R4A — npm audit remediation review (no upgrades)

Versions below were read from the current lockfile. Audit summary: **22 findings (10 moderate, 11 high, 1 critical)**. Patch thresholds are the first versions beyond the reported affected ranges, not a recommendation to upgrade without checking compatibility. No dependency was installed or changed for this review.

| Package / locked version | Severity / advisory IDs | Dependency path and exposure | Affected range / patch threshold | Suggested action and compatibility risk |
|---|---|---|---|---|
| `axios@1.18.1` | High; GHSA IDs 1240600, 1240601, 1240603, 1240604, 1240605, 1240607, 1240608, 1240626, 1240627, 1240628, 1240629, 1240634 | Direct production dependency; `follow-redirects` also in production graph | `<1.20.0`; target `>=1.20.0` | Patch in a separately reviewed dependency update; recheck request/redirect behavior and auth tests because this is shipped client code. |
| `follow-redirects@1.16.0` | High; 1242604, 1242605, 1244003 | Transitive via Axios; production graph | `<=1.16.1`; target `>1.16.1` | Upgrade through compatible Axios/dependency resolution; verify redirect/session boundary behavior. |
| `react-router-dom@7.18.0`, `react-router@7.18.0` | High; 1138769, 1250826, 1250828, 1250829, 1251023, 1251043, 1251045 | Direct production router dependency and its core package | `<7.18.5` for the current audit set; target `>=7.18.5` | Patch together and verify guards, direct loads, nested routing and redirects. |
| `zod@4.4.3` | High; 1243066 | Direct production dependency | `<4.6.6`; target `>=4.6.6` | Patch with schema/envelope/auth validation tests; review parsing behavior changes. |
| `vite@8.0.16` | High; 1242624, 1242653, 1242660, 1242726, 1242732 | Direct development/build dependency | `<=8.1.5`; target `>=8.1.6` | Patch and verify both Landing/Admin builds and plugin compatibility. |
| `cross-spawn@7.0.6` | Critical; 1250823 | Development-only via ESLint toolchain; Windows command spawning | `<7.1.0`; target `>=7.1.0` | Patch toolchain before running lint on untrusted command/path inputs; verify ESLint scripts. |
| `eslint@10.5.0` | Moderate; minimatch advisory family | Direct development dependency; transitive minimatch | Current affected minimatch resolution | Update compatible lint toolchain and rerun full/targeted lint; baseline lint errors are separate. |
| `typescript-eslint@8.61.1` | Moderate; advisory family affecting `@typescript-eslint/*` | Direct development dependency; parser/plugin support packages | `6.16.0–8.72.2` affected per audit; target a patched compatible release beyond range | Update the package family in a coordinated change; verify TypeScript ESLint config compatibility. |
| `@typescript-eslint/eslint-plugin@8.61.1`, `parser@8.61.1`, `type-utils@8.61.1`, `typescript-estree@8.61.1`, `utils@8.61.1` | Moderate; TypeScript-ESLint advisory family | Transitive through `typescript-eslint` | `6.16.0–8.72.2` affected per audit | Keep package family versions aligned; validate lint and parser performance. |
| `@eslint/config-array@0.23.5` | Moderate; minimatch advisory family | Transitive development lint dependency | `0.23.0–0.23.5` affected | Resolve with compatible ESLint dependency update; verify flat-config loading. |
| `minimatch@10.2.5` | Moderate; 1244623, 1251034 | Transitive development dependency through ESLint/TypeScript-ESLint | `<=11.0.7`; target `>11.0.7` where supported by parents | Let parent packages select compatible fix; avoid override until peer compatibility is confirmed. |
| `brace-expansion@5.0.6` | Moderate; 1123898, 1130591, 1130734, 1240103, 1240107, 1240111 | Transitive development dependency | Audit affected range includes `3.0.0–5.0.11`; target beyond `5.0.11` | Resolve through parent updates; verify glob/ESLint matching. |
| `browserslist@4.28.2` | Moderate; 1153171, 1153172 | Transitive build tooling | `<=4.28.6`; target `>4.28.6` | Update compatible build tooling; verify target-browser data generation. |
| `baseline-browser-mapping@2.10.37` | Moderate; 1193686 | Transitive build tooling | `<2.11.0`; target `>=2.11.0` | Update through parent package and rerun build. |
| `postcss@8.5.15` | Moderate; 1130709, 1139510 | Transitive CSS/build tooling | `<=8.5.22`; target `>8.5.22` | Resolve through compatible Tailwind/Vite graph; verify CSS output. |
| `nanoid@3.3.12` | Moderate; 1138811, 1139427 | Transitive dependency; audit exposure is dependency-path-specific | `<=3.3.17`; target `>3.3.17` | Update through parent dependencies; check bundle and build outputs. |
| `source-map-js@1.2.1` | Moderate; 1241209 | Transitive CSS/source-map tooling | `<1.2.2`; target `>=1.2.2` | Update through parent package; check build/source-map generation. |

**Environment hygiene:** the existing `.env` is tracked and modified in this working tree. Values were not printed or copied. Keep it out of commits; move environment configuration to ignored local files and add a sanitized `.env.example` only in a separately approved hygiene task. Do not untrack it or rewrite history as part of R4A.

## Phase 03A R1 UI foundation

No dependency was added, removed, or upgraded. Native HTML controls/dialog/details and the existing React, Tailwind 4, `lucide-react`, class helpers, RHF/Zod, Sonner package inventory and Phase 01 types were reused where relevant. No chart library, calendar engine, TanStack package, Storybook, or component-test runner was added. The production shell migration is not performed; no API/runtime dependency is introduced by the presentation shell.
# Phase 03A R3 dependency reconciliation

| Package family | R3 consumer | Outcome |
|---|---|---|
| Radix UI primitives (dialog, dropdown, popover, tooltip, tabs, checkbox, radio, switch, select, label, alert dialog, avatar) | Accessible shared Admin controls and responsive overlays | BLOCKED: npm registry install did not complete; not added |
| `@tanstack/react-table` | Controlled advanced Admin data table | BLOCKED: not added |
| `recharts` | Accessible Admin Data chart wrapper when a real API data consumer exists | BLOCKED: not added; current dashboards have no verified metric source |
| `react-day-picker`, `date-fns` | Calendar and date range selection | BLOCKED: not added |
| `cmdk` | Admin command/combobox | BLOCKED: not added |
| `sonner` | Admin notifications | Reused; already present before R3 |

R3 attempted installation using the package versions selected during preflight, including a retry with `--no-audit --no-fund`. The process stalled without registry output and was stopped. `package.json` and `package-lock.json` were not updated by R3. Do not treat the R3 target library stack as installed or ready; retry package install only after npm registry connectivity is restored.

## Phase 02 R4B dependency audit status

`npm ls --depth=0` completed with the installed dependency tree and no missing/invalid peer report. `npm audit --json` could not reach `registry.npmjs.org` because DNS resolution returned `ENOTFOUND`; current vulnerability status is unknown. Previous 22-finding audit entries above are historical results for the then-current lockfile and must not be presented as a fresh R4B result. No package was installed/upgraded and no `npm audit fix` was run.
