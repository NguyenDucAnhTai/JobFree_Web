# Phase 03A Learning Guide — Shared Admin UI Foundation

This guide explains the Phase 03A implementation as it exists in this repository. It is an English repository document; explanations include Vietnamese to support the JobFree team.

## Scope and status labels

- **Implemented:** source code and local validation exist in Phase 03A.
- **Illustrative:** examples show how a future feature can compose the primitives; they are not implemented API modules.
- **Future work:** requires later phases and approvals.
- **Unavailable:** cannot be claimed from current source or test infrastructure.

Phase 03A adds an independently composable presentation shell, but does not migrate production routes or implement authentication, authorization policy, API business modules, or a Staff Portal. Phase 02 remains runtime-deferred; production shell adoption and Phase 03B require their gates.

## What was built and why

| Component | Actual source | Main export/function | Why it exists |
|---|---|---|---|
| UI primitives | `src/components/ui/button.tsx`, `button.variants.ts`, `input.tsx`, `table.tsx` | `Button`, `buttonVariants`, `Input`, `Table*` | One small set of repeatable controls with consistent focus, disabled, and semantic states. |
| Admin page structure | `src/components/admin/AdminPage.tsx` | `AdminPage`, `AdminPageHeader`, `AdminSection` | Gives Admin pages a stable content width and heading hierarchy without replacing the production shell. |
| Admin theme | `src/components/admin/admin-theme.css` | `[data-admin-console]` tokens | Keeps Admin colors and dialog styling inside the Admin root. |
| Navigation rendering | `src/components/admin/AdminNavigation.tsx` | `AdminNavigation` | Displays supplied links; it deliberately does not make access decisions. |
| Table and pagination | `src/components/admin/AdminDataTable.tsx`, `AdminPagination.tsx` | `AdminDataTable`, `AdminPagination` | Presents typed rows and keeps cursor and numbered server pagination distinct. |
| Controlled filters | `src/components/admin/AdminFilterBar.tsx` | `AdminSearchInput`, `AdminSelectFilter`, `AdminDateRangeFilter` | Keeps filter values in the feature/page owner, so the component cannot silently filter only one loaded page. |
| Async states | `src/components/admin/AdminAsyncState.tsx` | `AdminAsyncState` | Makes loading, empty, forbidden, auth-required and error states explicit. |
| Form presentation | `src/components/admin/AdminFormField.tsx` | `AdminFormField`, `AdminFormActions` | Associates labels, control IDs, descriptions and validation errors. |
| Dialog presentation | `src/components/admin/AdminDialog.tsx` | `AdminDialog`, `AdminConfirmDialog` | Provides native dialog semantics while leaving actual actions and mutation state with the caller. |
| Domain display | `src/components/admin/AdminDisplay.tsx`, `admin-formatters.ts` | `AdminMoneyDisplay`, `AdminDateTimeDisplay`, `formatAdminMoney` | Preserves money precision and displays timestamps in the agreed business timezone. |
| Barrel | `src/components/admin/index.ts`, `src/components/ui/index.ts` | Re-exports | Offers one local import surface for the implemented primitives. |
| Current consumers | `src/pages/admin-system/AdminSystemDashboard.page.tsx`, `src/pages/admin-data/AdminDataDashboard.page.tsx` | Dashboard page components | Demonstrates adoption behind existing protected routes without enabling business functionality. |

### Reused code and principles

- Existing Tailwind CSS, CVA, `clsx`, `tailwind-merge`, Lucide, Zod, React Router, and Phase 01 API types were reused. No dependency was installed.
- `src/api/admin/adminApi.types.ts` supplies cursor/page and money wire types. `src/utils/cn.util.ts` supplies class merging.
- The implementation applies composition, single responsibility, controlled inputs, semantic HTML, fail-closed display of invalid data, and separation of presentation from authorization/business operations.
- `InternalLayout`, protected route modules, route guards, and the legacy `src/admin/` app were not migrated.

### Concepts behind this foundation

- **Design system vs component library:** the Admin tokens and interaction conventions in `admin-theme.css` are the design system rules; `src/components/ui/` and `src/components/admin/` contain components that implement some of those rules. Neither folder is a complete replacement for the JobFree Admin product.
- **Tokens:** semantic CSS variables such as `--admin-surface`, `--admin-border`, and `--admin-focus` let components share meaning without scattering unrelated color choices.
- **Tailwind and shadcn-compatible architecture:** Tailwind utilities style local React components. shadcn/ui is a copy-and-own component approach, not a runtime framework required here. The repository currently has small compatible primitives and Radix Slot, but did not run a shadcn generator or migrate the existing system.
- **Composition:** a page combines small components through props and children. For example, a page may compose `AdminPage`, `AdminPageHeader`, `AdminFilterBar`, `AdminDataTable`, `AdminPagination`, and `AdminAsyncState`; no universal page builder is needed.
- **Controlled vs uncontrolled:** controlled inputs receive `value` plus `onChange`; the feature owns state and request timing. The Phase 03A filter controls intentionally follow that pattern.
- **Presentation vs business components:** shared primitives render values and call supplied callbacks. A feature service/page owns endpoint mapping, validation, permission context, mutations, and concurrency.
- **Shared UI vs Portal composition:** pages and controls can be reused by Admin System, Admin Data, or future Staff views. Portal routes, shell, menu composition, identity and authorization belong to a separate composition boundary. The final shared shell is not implemented.
- **Client vs server sorting/filtering:** a current page of rows is only a subset. Local sorting/filtering can misrepresent the full dataset. These components expose controlled state; a feature must use server semantics when its contract requires them.
- **Async state:** loading, empty success, no results, forbidden, authentication required, and request failure describe different conditions and should remain different.
- **Validation boundary:** `AdminFormField` associates labels and errors; it does not validate a business payload. The feature schema validates submitted data and the Backend validates it again.
- **Dialog boundary:** a confirmation dialog is presentation. The caller owns mutation, pending/error state, authorization and duplicate-request policy.
- **Authorization-ready UI:** a future composition layer may filter navigation using verified Backend capabilities, but Phase 03A adds no evaluator or role map. Hidden links/buttons improve usability only; they are not a security boundary.
- **Phase 04/05 reuse:** a future Dashboard or Job Operations feature can reuse the page, async, table, filter, pagination, form, and domain display primitives while adding only its contract-backed DTO/service and owning route composition after the required phase gates.

## Component communication

```mermaid
flowchart LR
  Route[Existing role-protected route] --> Page[Admin dashboard/page]
  Page --> Layout[AdminPage primitives]
  Page --> Async[Async state presentation]
  Page --> Filters[Controlled filter inputs]
  Page --> Table[Typed data table]
  Table --> Pagination[Cursor or numbered pagination]
  Page --> Display[Money/date/status display]
  Page --> Dialog[Dialog presentation]
  Page --> API[Phase 01 API client and wire types]
  API -. future feature service owns requests .-> Page
  Guard[Existing guard] -. unchanged authorization boundary .-> Route
```

**Vietnamese:** Trang hoặc feature giữ state và quyết định gọi service nào. Các component chung chỉ nhận props và hiển thị. Guard hiện có vẫn quyết định có vào được route hay không; component điều hướng không cấp quyền.

## Shared API/client boundary

**Implemented:** the shared HTTP client and Admin API types belong to Phase 01 under `src/api/admin/`. Phase 03A reuses type contracts such as `CursorPage`, `NumberPage`, `MoneyDtoSchema`, and `SignedMoneyDtoSchema`; it adds no endpoint-specific service and performs no live request.

**Future integration flow:** a feature service uses the existing Admin client and contract-backed DTOs; a page owns loading/filter/pagination state; shared components render the state. Do not make a component call `fetch`/Axios directly, invent an endpoint, unwrap a response globally, or add a mock fallback.

### Request sequence (illustrative future module)

```mermaid
sequenceDiagram
  participant User
  participant Page as Feature page
  participant Service as Feature API service
  participant Client as Phase 01 Admin client
  participant BE as Backend
  participant UI as Shared UI components
  User->>Page: Change a controlled filter
  Page->>UI: Pass value and onChange
  UI-->>Page: Emit new value
  Page->>Service: Request data with query and AbortSignal
  Service->>Client: Use configured Admin API boundary
  Client->>BE: Send request under existing token-provider boundary
  BE-->>Client: Contract response or Problem Details
  Client-->>Service: Preserve response/error semantics
  Service-->>Page: Typed feature result
  Page->>UI: Pass rows, async state, and server pagination
  UI-->>User: Render rows or a distinct state
```

This is a teaching diagram, not evidence that a Phase 03A endpoint request ran.

## Important implementation examples

### 1. Typed table and server sorting

Source: `src/components/admin/AdminDataTable.tsx`; `AdminDataTable`.

```tsx
<AdminDataTable
  rows={rows}
  getRowId={(row) => row.id}
  columns={columns}
  sorting={sorting}
  onSortingChange={setSorting}
/>
```

`rows`, columns, and stable ID logic are supplied by the owning feature. Sorting is controlled and emits a column key; the feature translates it to a documented server field. The shared component does not sort only the current page or invent Backend field names.

**Vietnamese:** Bảng chỉ trình bày dữ liệu. Feature chịu trách nhiệm gọi API và đưa thứ tự sắp xếp đã được Backend contract xác nhận.

Concept: controlled component, dependency inversion, server-authoritative data.

### 2. Cursor and numbered pagination

Source: `src/components/admin/AdminPagination.tsx`; `AdminPagination`.

```tsx
<AdminPagination
  kind="cursor"
  page={response.meta.page}
  onNext={(cursor) => loadNext(cursor)}
/>
```

The cursor is forwarded untouched and only offered when `hasMore` and `nextCursor` permit it. Numbered pagination is a separate union branch and uses the server's page metadata. The component does not derive totals for cursor responses.

Concept: discriminated unions encode different protocol semantics instead of pretending two APIs are identical.

### 3. Controlled filters

Source: `src/components/admin/AdminFilterBar.tsx`; `AdminSearchInput`, `AdminSelectFilter`, `AdminDateRangeFilter`.

```tsx
<AdminSearchInput label="Tìm kiếm" value={query} onChange={(event) => setQuery(event.target.value)} />
```

The value has one owner. A feature may debounce or submit it, but those semantics are outside the input. The same principle applies to select and date range controls.

Concept: one-way data flow, explicit state ownership.

### 4. Async states

Source: `src/components/admin/AdminAsyncState.tsx`; `AdminAsyncState`.

```tsx
<AdminAsyncState state="forbidden" />
```

The component keeps forbidden, authentication-required, empty, no-results, and generic failure distinct. A `retry` callback is optional and caller-owned. Safe user-facing text is not a substitute for server authorization.

Example handling remains with the page:

```tsx
if (query.isLoading) return <AdminAsyncState kind="loading" />;
if (query.error) return <AdminAsyncState kind="error" error={query.error} onRetry={refetch} />;
if (query.data.items.length === 0) return <AdminAsyncState kind={query.hasFilters ? "no-results" : "empty"} />;
```

This is illustrative; no query hook or business API feature was added.

Concept: explicit state modeling; do not collapse different failure causes into “no data”.

### 5. Accessible form field

Source: `src/components/admin/AdminFormField.tsx`; `AdminFormField`.

```tsx
<AdminFormField
  label="Tên danh mục"
  error={error}
  renderControl={(props) => <Input {...props} value={name} onChange={handleChange} />}
/>
```

The helper supplies an ID, `required`, `aria-invalid`, and an `aria-describedby` containing present description/error IDs. Validation and submission remain with the form owner.

Concept: semantic association and accessible error context.

### 6. Confirmation presentation

Source: `src/components/admin/AdminDialog.tsx`; `AdminConfirmDialog`.

```tsx
<AdminConfirmDialog
  open={confirmOpen}
  onOpenChange={setConfirmOpen}
  title="Xác nhận thay đổi"
  description="Kiểm tra lại thao tác trước khi tiếp tục."
  confirmLabel="Tiếp tục"
  pending={pending}
  errorMessage={errorMessage}
  onConfirm={submitOwnedAction}
/>
```

The dialog displays pending/error state and invokes the supplied callback. The owning feature validates authorization and performs the operation. While pending, dismissal and repeat submission are disabled. This dialog does not make an operation safe by itself.

Concept: separation of concerns; action execution stays at the business boundary.

### 7. Exact money and business-local dates

Source: `src/components/admin/admin-formatters.ts`; `formatAdminMoney`, `formatAdminDateTime`, `formatAdminDate`.

```ts
formatAdminMoney({ amount: "9007199254740993", currency: "VND" });
formatAdminDateTime("2026-01-01T00:00:00Z");
```

Money is validated with the Phase 01 Zod schemas, converted directly to `BigInt` for formatting, and never passed through JavaScript `Number`. Date/time uses `Asia/Ho_Chi_Minh`; date-only values are validated and formatted using UTC to avoid timezone day shifts. Missing and invalid values remain different.

Concept: preserve wire precision; validate at the boundary; distinguish absence from corruption.

## How to add a future API-backed feature

This walkthrough is **illustrative**; no business API feature was implemented in Phase 03A.

Example composition for a later Job List page (props/state names below are illustrative):

```tsx
<AdminPage>
  <AdminPageHeader title="Ca làm" description="Danh sách theo bộ lọc hiện tại." />
  <AdminFilterBar activeCount={activeCount} onClear={clearFilters}>
    <AdminSearchInput label="Tìm kiếm" value={query} onChange={onQueryChange} />
  </AdminFilterBar>
  {loading ? <AdminAsyncState kind="loading" /> : (
    <AdminDataTable caption="Danh sách ca" rows={rows} getRowId={(row) => row.id} columns={columns} />
  )}
  <AdminPagination kind="cursor" page={page} onNext={loadNext} />
</AdminPage>
```

The snippet shows composition only. The API endpoint, DTO, filters, columns, and pagination state must be confirmed in the later feature phase before implementation.

1. Read the current owning PRD, Backend contract, and the relevant Phase 00 endpoint evidence. Confirm the endpoint is implemented and whether runtime access is available.
2. Reuse the Phase 01 Admin Axios client and define only the feature DTOs proven by the contract. Preserve the response envelope and pagination variant.
3. Add a small feature service under its owning feature area. Keep request construction outside shared display components.
4. In the feature page, own the filter, sorting, pagination, loading, error, and cancellation state. Pass controlled values and callbacks to shared controls.
5. Render distinct loading, empty, no-results, forbidden, auth-required, and error states. Do not convert a failure into empty success or fixture data.
6. For rows, supply stable IDs and typed cells to `AdminDataTable`; send pagination cursors/page numbers back unchanged according to the API contract.
7. Use exact money/date/status display helpers. Unknown states should remain visible as unmapped until the product contract defines them.
8. For a mutation, validate capability at the approved boundary and rely on Backend authorization. Use confirmation presentation only when appropriate; keep idempotency, concurrency, audit, and error handling in the feature/service boundary.
9. Add adapter-backed unit tests and supported UI/accessibility tests. Verify no stale data or request result overwrites a newer query.
10. Run targeted lint, builds, tests, and `git diff --check`; report browser and runtime checks only if actually performed.

## Phase 03A R1 — shared shell and control composition

### Architecture and separation

```mermaid
flowchart LR
  Route[Existing guarded Admin route] --> Layout[Current InternalLayout remains wired]
  Future[Approved future caller] --> Shell[AdminShell presentation]
  Shell --> Sidebar[AdminSidebar + grouped links]
  Shell --> Header[AdminHeader + breadcrumb/account]
  Shell --> Page[Caller page content]
  Page --> Controls[UI primitives and Admin compositions]
  Caller[Route owner] --> Props[Supplied nav/account/actions]
  Props --> Shell
  Guard[Auth/role guards] -. separate boundary .-> Route
  API[Backend authorization] -. authoritative .-> Route
```

Composition means the shell receives content, navigation, display identity, and callbacks as props. The shell does not inherit from an auth class or reach into the store. Admin System and Admin Data may share this visual composition; Staff must provide its own portal-specific navigation/route composition. Reusing a button/table does not imply reusing Admin permissions.

Source: `src/components/admin/AdminShell.tsx`, `AdminShell`.

```tsx
<AdminShell
  groups={navigationGroups}
  account={{ displayName: verifiedDisplayName, secondaryLabel: accountContext }}
  breadcrumbs={[{ label: "Admin System", to: "/admin-system" }, { label: "Tổng quan" }]}
  onLogout={logout}
  logoutPending={logoutPending}
>
  <AdminPageContent>{page}</AdminPageContent>
</AdminShell>
```

The example is illustrative: R1 creates the shell but intentionally does not replace production `InternalLayout`. A future migration must pass information from its approved caller and keep the existing guarded route. `AdminShell` has no auth-store import, role mapping, capability grant, or API call. Links are presentation only.

### Header, sidebar, navigation groups and breadcrumb

The shell composes `AdminHeader`, `AdminSidebar`, `AdminNavigationGroup`, `AdminBreadcrumb`, and `AdminAccountMenu`. Desktop collapse state and mobile drawer state are local presentation state. Mobile navigation uses a native modal `<dialog>`; account/logout data is supplied through props. Existing `AdminNavigation` was extended with optional collapsed presentation and a caller callback, so link rendering is not duplicated. Group headings disappear in collapsed mode while each link retains an accessible name/title.

### Controlled and uncontrolled inputs

Admin filters and tables are controlled: the feature/page owns `value` and sends changes to its API/query boundary. Native controls such as `<select>` and `<input type="date">` supply keyboard behavior without a custom widget. `Popover`/`DropdownMenu` are native disclosure wrappers; their children are not assigned ARIA `menu` semantics. Use them for disclosure content, and use native links/buttons inside.

`Tabs` is controlled by `value` and `onValueChange`; its tab list implements Left/Right/Home/End key movement and skips disabled tabs. The caller must provide unique values and a valid enabled `value` to show a selected panel. If `value` is invalid/disabled or there are no enabled tabs, the component does not invent a business selection; no panel is selected. `RadioGroup` is a fieldset of native radio controls. No component stores server record/filter state on behalf of the page.

### Typed data table and date range

Source: `src/components/admin/AdminDataTable.tsx`, `AdminDataTable<TRow>`.

```tsx
<AdminDataTable<JobRow>
  caption="Danh sách ca"
  columns={columns}
  rows={page.items}
  getRowId={(row) => row.jobId}
  sorting={query.sorting}
  onSortingChange={query.setSorting}
  visibleColumnIds={query.visibleColumns}
  onVisibleColumnIdsChange={query.setVisibleColumns}
  renderRowActions={(row) => <JobRowActions job={row} />}
/>
```

`columns` supplies typed `cell(row)`, stable identifiers, optional server `sortKey`, alignment, and whether a column may be hidden. The page controls visible column IDs, sorting and actions. Unknown visibility IDs are ignored, non-hideable columns remain visible, and the table retains at least one valid data column. The table never sorts a partial page locally, invents totals, or mutates data. `AdminRowActionMenu` renders a labeled inline action group so actions are not clipped by the table's horizontal scroll container; action labels and callbacks belong to the consumer.

`Tooltip` currently provides only the browser-native `title` hint. Do not use it for critical action instructions or as a substitute for an accessible name; a full tooltip primitive is deferred.

`AdminDateRangeFilter` preserves `YYYY-MM-DD` values and validates actual calendar dates with `validateAdminDateRange` (`src/components/admin/admin-date-range.ts`). It treats the supplied range as inclusive-start/exclusive-end and compares date-only values lexically after validating their calendar shape; it does not convert them to UTC timestamps. A feature must use this only when its endpoint defines the same range convention.

### Forms, async state and business display

Existing `AdminFormField` connects labels/descriptions/errors with `useId`; `AdminFormSection` and `AdminFormActions` standardize grouping and actions. The form page uses the installed React Hook Form + Zod approach. A shared field does not validate business rules, submit a mutation, infer permissions, or control retry semantics. `AdminDialog` uses native modal focus behavior; `AdminConfirmDialog` disables dismissal and confirmation while the caller reports pending. Browser focus restoration still requires runtime verification.

`AdminAsyncState` remains the owner of the shared state vocabulary; it now accepts an optional loading skeleton view and distinguishes service-unavailable, validation and conflict states. `AdminFeedback` adds reusable skeleton shapes, explicit KPI states, chart framing, freshness display and detail/key-value layout. These are display components: values, freshness, formulas and accessible chart alternatives must come from an approved feature/API. Error text is safe and never renders raw exceptions.

`AdminMoneyDisplay` and the existing formatter preserve integer VND strings, distinguish missing/invalid values from zero, and use exact integer formatting. `AdminStatusBadge` receives caller state/label/tone; the shared UI does not define domain enum mappings.

### End-to-end future page walkthrough

1. An approved Admin route and its existing guard establish the current verified principal before rendering protected content.
2. The owning feature defines only the endpoint-supported query/DTO and calls the existing Phase 01 API client. No request is added by this UI checkpoint.
3. The page owns filters, sorting, pagination, cancellation and async result state. It passes controlled values into `AdminFilterBar`, `AdminDataTable`, and `AdminPagination`.
4. It renders `AdminAsyncState` for loading/empty/error/stale/forbidden states and passes only verified response values to `AdminKpiCard`, formatters or chart content.
5. It supplies stable row keys and supported actions. A dialog may present confirmation, but the feature owns permission UX, command request, idempotency/version policy and server-confirmed result.
6. Admin System and Admin Data can supply their own menu groups and breadcrumbs to the same `AdminShell`. Staff composes a separate route/menu while reusing non-domain primitives.
7. Before migration, an owner approves production shell ownership; the migration preserves guards/direct routes and is verified at supported viewports.

For an isolated presentation preview, run `node node_modules/vite/bin/vite.js --mode admin-preview --host 127.0.0.1 --port 5174` and open `http://127.0.0.1:5174/__admin-ui-preview`. This dev-only page uses synthetic display fixtures, does not enter application routes, and must never be used to infer authentication or permissions. Stop the Vite process when finished.

### Five practical exercises (R1)

1. Compose a shell preview with synthetic display labels and local no-op logout; do not mount a production route or create an authenticated user.
2. Build two navigation groups, verify the collapsed accessible names by DOM inspection, and explain why menu visibility is not authorization.
3. Add a required and optional table column with controlled visible IDs; prove the table itself does not alter the dataset or query.
4. Test leap-day, same-day, reversed, and valid `[start,end)` date-only values. Explain why the date control does not add a timezone conversion.
5. Render KPI states for numeric zero, missing, stale source and error. Explain why these states cannot be represented as a fabricated zero.

The guide's original five exercises and ten review questions with suggested answers remain below/above this addendum and continue to apply.

### Giải thích nhanh bằng tiếng Việt

- **Composition:** `AdminShell` ghép Sidebar, Header và nội dung trang từ props. Mỗi portal tự truyền menu và thông tin hiển thị; component dùng chung không tự đọc tài khoản hay quyết định quyền.
- **Controlled component:** trang sở hữu giá trị tìm kiếm, filter, sort và pagination; component con chỉ hiển thị giá trị rồi gọi callback. Nhờ vậy không có bộ lọc “ngầm” chỉ áp dụng lên các dòng đang tải.
- **Tách UI khỏi nghiệp vụ:** bảng, badge, dialog và KPI chỉ trình bày dữ liệu. Feature/API/Backend mới chịu trách nhiệm xác thực, quyền, quy tắc trạng thái, số tiền, audit và kết quả mutation.
- **Ngày thuần và thời điểm:** `YYYY-MM-DD` giữ nguyên ngày lịch; timestamp là một thời điểm và được format theo `Asia/Ho_Chi_Minh`. Không tự đổi ngày filter qua UTC.
- **Dùng shell sau này:** chỉ chuyển route production sau khi owner phê duyệt, giữ nguyên guard, truyền menu/account/logout từ caller, và kiểm tra trực tiếp các route ở desktop/mobile. R1 chưa chuyển route nào.

**Vietnamese:** Luồng ngắn gọn là “contract → service → page state → component chung”. Đừng để component tự đoán endpoint, quyền truy cập hoặc dữ liệu giả.

## Debugging checklist

- Confirm the route/guard and current role context before diagnosing a blank screen; do not bypass the guard.
- Inspect the request URL, configured Admin origin/prefix, cancellation signal, and token-provider result without printing secrets.
- Compare DTO fields and nullability against the contract and Backend source. Preserve envelope and cursor metadata.
- Check whether a response is stale relative to the latest filters before applying it.
- Treat `forbidden`, `auth-required`, network/service errors, empty data, and malformed payload as separate states.
- For bad money display, inspect the input schema result and ensure no `Number()` conversion occurred.
- For date issues, distinguish an RFC timestamp with timezone from a date-only value.
- Reproduce with a local adapter/fixture first; never use production credentials or trigger a financial mutation to debug.

## Known limitations and future work

- **Unavailable:** Browser/component keyboard tests and visual screenshots; no component/browser harness was present for this checkpoint.
- **Not implemented:** Admin shell migration, capability-filtered navigation, authentication/session integration, business services, chart components, Staff portal, and production module actions.
- **Not verified:** live Backend availability or runtime authentication.
- The dashboards are consumers of presentation primitives only and are still governed by existing routes/guards.

## Exercises

1. Build a controlled search field whose query changes trigger a documented server request. Explain why the shared input must not fetch.
2. Add a cursor response with `hasMore: true` and a null cursor. What should the pagination control do, and why?
3. Render a Money DTO above `Number.MAX_SAFE_INTEGER`; show how the exact amount survives formatting.
4. Design states for a successful empty response, a 403, and a network failure. Explain why they must not share the same view.
5. Add a destructive confirmation flow. Identify which layer validates permission, which layer submits the request, and which component only presents the confirmation.

## Technical review questions

1. Why does the table accept a `getRowId` callback?
2. Why are cursor and numbered pagination a discriminated union?
3. Why should server-side sorting not sort only the current page in the browser?
4. How do `value` and `onChange` prevent hidden filter state?
5. Why is a forbidden state not equivalent to an empty state?
6. What does `aria-describedby` connect in `AdminFormField`?
7. Why does the shared dialog not perform the business mutation itself?
8. How does the money formatter preserve int64 precision?
9. Why are date-only values treated differently from timestamps?
10. Why can a visible navigation item never prove that a user is authorized?

## Suggested answers

1. Stable identity keeps row reconciliation and feature actions attached to the correct record when rows change.
2. They carry different cursor/metadata semantics, so the type system prevents pretending that a cursor is a page number.
3. The browser has only the loaded subset; local sorting can falsely present a page as globally sorted.
4. The page owns the state and passes it down, making the data flow explicit and testable.
5. Forbidden means access was denied; empty means an authorized successful query returned no rows.
6. It connects the input to its helper description and/or validation error for assistive technology.
7. Authorization, request semantics, audit, and retry/idempotency belong to the owning business boundary, not a presentation primitive.
8. It validates a string DTO and uses `BigInt` directly, avoiding lossy conversion through `Number`.
9. A timestamp identifies an instant and needs timezone conversion; a date-only value represents a calendar date and should not shift across timezones.
10. Navigation is presentation. Backend enforcement and verified capability evaluation determine access; a hidden or shown link cannot replace them.

## R3 production route integration

`src/layouts/internal/AdminConsole.layout.tsx` uses the shared `AdminShell` inside the existing guarded Admin System/Data routes. It reads account name and role from `useAuthStore` and delegates logout to the same store action. It does not perform authorization; the existing route guards and Backend remain responsible for access decisions. Customer Support remains on `InternalLayout`.

`src/pages/admin-data/AdminDataDashboard.page.tsx` and `src/pages/admin-system/AdminSystemDashboard.page.tsx` now use production page compositions and explicit unavailable states. They do not insert preview fixtures or invented business metrics. The isolated preview entry and Vite middleware were removed.

The planned Radix primitives, TanStack Table, Recharts, DayPicker/date-fns calendar and cmdk combobox remain unavailable because npm registry installation stalled. The shared R2 semantic table/native controls remain in use until installation succeeds. The changed production routes still need build, lint, browser, responsive and accessibility verification.

## R4: Áp dụng theme Admin vào giao diện đang chạy

Theme vận hành được tách khỏi theme màn hình đăng nhập để tránh thay đổi Authentication: `src/components/admin/AdminPage.tsx` import `admin-console-theme.css`, còn `src/pages/auth/Login.page.tsx` vẫn import `admin-theme.css`. Các token nằm dưới `[data-admin-console]`, do đó không ảnh hưởng Public hay Customer Support.

Ví dụ token thực tế:

```css
[data-admin-console] {
  --admin-primary: #facc15;
  --admin-primary-soft: #fef3c7;
  --admin-foreground: #18181b;
  --admin-background: #f7f8fa;
}
```

`AdminNavigation.tsx` sử dụng `--admin-primary-soft` cho route đang chọn. `button.variants.ts` dùng vàng cùng chữ tối cho nút chính. `admin-controls.tsx` bọc nội dung Radix portal bằng `data-admin-console`: portal thường được gắn dưới `document.body`, ngoài cây DOM nơi token được khai báo; wrapper giúp Select/Dialog/Popover/Dropdown tiếp tục nhận được cùng biến CSS.

`AdminConsole.layout.tsx` chỉ chuyển danh sách link đã được route caller cung cấp, nhãn tài khoản và callback logout có sẵn vào `AdminShell`. Nó không cấp quyền hoặc tạo route. Hiện mỗi khu Admin chỉ cung cấp một mục điều hướng; sidebar không điền liên kết giả.

### R4 verification boundary

- Automated: 86 Node tests pass; build and lint results are in the R4 report.
- Not verified in browser: actual visual results at requested widths, keyboard flow, contrast and portal appearance. Local server was unreachable from the built-in browser. A human signed-in review is required; no authentication bypass was used.
- `npm audit` could not reach npm registry (`ENOTFOUND registry.npmjs.org`); vulnerability status is unknown.
