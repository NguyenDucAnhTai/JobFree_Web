# Phase 03A Login UI Learning Guide

This guide describes the code actually implemented for the `/login` page. Authentication itself remains deferred.

## Architecture

```mermaid
flowchart LR
  Route[AuthRoute / GuestGuard] --> Page[Login.page.tsx]
  Page --> Form[AdminLoginForm]
  Form --> RHF[React Hook Form]
  RHF --> Resolver[zodResolver]
  Resolver --> Schema[adminLoginSchema]
  Form --> Shared[Input / Button / AdminFormField]
  Form -. optional callback only .-> Future[Future Auth service]
  Future -. Phase 02 only .-> Session[Session + token + session-context]
```

The optional callback is not connected by the current page. No request or session is created.

## Files and responsibilities

| Source | Exports / API | Responsibility |
|---|---|---|
| `src/pages/auth/Login.page.tsx` | `LoginPage` | Responsive brand and form composition at the existing `/login` route. |
| `src/features/auth/components/AdminLoginForm.tsx` | `AdminLoginForm`, `AdminLoginFormProps` | RHF state, validation integration, password visibility, safe form errors, optional async callback. |
| `src/features/auth/schemas/admin-login.schema.ts` | `adminLoginSchema`, `AdminLoginInput`, `AdminLoginValues` | Validation contract and inferred TypeScript input/output types. |
| `src/features/auth/schemas/admin-login.schema.test.mjs` | Node tests | Nine schema boundary tests; these are not component interaction tests. |
| `src/components/ui/input.tsx` | `Input` | Shared `forwardRef` input compatible with RHF registration. |
| `src/components/ui/button.tsx` | `Button` | Shared semantic button with safe default `type="button"`; submit use is explicit. |
| `src/components/admin/AdminFormField.tsx` | `AdminFormField` | Connects label/control IDs and optional description/error ARIA references. |
| `src/components/admin/admin-theme.css` | `[data-admin-console]` variables | Admin-scoped color, focus, and control tokens. |
| `src/routes/auth/Auth.route.tsx` | `AuthRoute` | Existing `/login` route beneath `GuestGuard`; unchanged. |

## React Hook Form flow

`useForm<AdminLoginInput, unknown, AdminLoginValues>` uses the schema-derived input and parsed output. `zodResolver(adminLoginSchema)` is the single validation path. `defaultValues` are empty; `mode: "onBlur"` validates on blur and `reValidateMode: "onChange"` rechecks corrected fields. The form uses `register`, `handleSubmit`, `formState.errors`, `formState.isSubmitting`, `setError`, and `clearErrors`.

```tsx
const { register, handleSubmit, formState: { errors, isSubmitting } } =
  useForm<AdminLoginInput, unknown, AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { email: "", password: "" },
  });
```

`register("email")` and `register("password")` provide the input name, handlers, and ref. The shared `Input` forwards that ref to the native input. No duplicate `useState` form values are maintained.

**Vietnamese:** RHF giữ giá trị và trạng thái form; Zod kiểm tra. `AdminFormField` chỉ gắn nhãn và thông báo lỗi với input. Trang hiện tại không gửi thông tin đăng nhập đi.

## Schema inference and credential handling

```ts
export const adminLoginSchema = z.object({
  email: z.string().trim().min(1, "Vui lòng nhập email.")
    .pipe(z.email("Vui lòng nhập email hợp lệ.")),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export type AdminLoginInput = z.input<typeof adminLoginSchema>;
export type AdminLoginValues = z.output<typeof adminLoginSchema>;
```

Email surrounding whitespace is trimmed before format validation. Password is only checked for an empty string; whitespace and all other characters are preserved. No speculative password-strength rule is added for existing accounts.

Input and output types are distinct concepts even when most fields have the same TypeScript primitive: Zod may transform the email, so the validated output is the correct value type to pass to the future callback.

## Field-level vs form-level errors

- Field errors come from `formState.errors.email/password` and are passed to `AdminFormField`. It generates a control ID and associates its error through `aria-describedby`; `aria-invalid` is set on the input.
- Form-level errors use `setError("root.server", ...)` and render as an alert. Raw thrown values, backend bodies, and stack traces are never shown.
- Known future failure codes map to safe messages. Invalid credentials use one combined message so the UI does not disclose whether an account exists. The code strings are a frontend presentation contract, not a claim about current Backend responses.

## Password visibility and pending submissions

`showPassword` is the only local visibility state. The toggle uses `type="button"`, changes `aria-label`, exposes `aria-pressed`, and changes the input `type` without changing its value or validation registration.

When a future callback is supplied, RHF exposes `isSubmitting`, the submit button becomes disabled, and a ref lock blocks duplicate callback calls. When no callback is supplied, a valid submit only displays the unavailable message. The page does not simulate network delay.

## Future Authentication boundary

```text
Login Form
→ Zod validation
→ React Hook Form submit
→ Admin Authentication Service (future)
→ Supabase signInWithPassword (future)
→ Supabase session (future)
→ Phase 01 Token Provider (future)
→ GET /v1/internal/session-context (future)
→ verified authorization context and approved Portal (future)
```

Only the form/schema/presentation side exists here. The page does not import Supabase, the legacy mock service, JWT parsing, token storage, auth state mutation, or role assignment. Supabase authentication alone must not later be treated as sufficient Admin authorization.

## Practical exercises

1. Add a schema test for an email that includes tabs/newlines around the valid address. Check whether `.trim()` behavior is acceptable and keep password handling unchanged.
2. Use `AdminFormField` to add an accessible error and verify that `aria-describedby` refers to the rendered error element.
3. Supply a local test-only async callback to `AdminLoginForm` and observe `isSubmitting`; do not connect it to a real auth service.
4. Add a safe presentation message for a future `service-unavailable` callback error without rendering the raw object.
5. Sketch Phase 02 service wiring and identify which files would own session persistence, token-provider configuration, session-context verification, and portal decision. Do not implement them as part of this exercise.

## Review questions

1. What does `register()` provide to the input?
2. Why does the shared Input need `forwardRef`?
3. What is `handleSubmit` responsible for?
4. Where are field errors and form-level errors stored?
5. What does `formState.isSubmitting` represent?
6. What role does `zodResolver` play?
7. Why define both schema input and output types?
8. Which field is transformed, and which field must stay exact?
9. Why is frontend validation not credential verification?
10. Why is the optional callback a boundary rather than an Authentication implementation?

## Suggested answers

1. It returns the field name, event handlers, and ref registration used by RHF.
2. RHF needs the ref to focus invalid fields and register native input behavior.
3. It validates through the configured resolver, prevents the valid callback on invalid data, and passes parsed output on success.
4. Field errors are in `formState.errors`; the global/server message is in the `root.server` error slot.
5. It is true while the async valid-submit callback is pending; it is not simulated by this page.
6. It adapts Zod schema validation to React Hook Form.
7. Input values may be transformed during parsing; the callback should receive validated output types.
8. Email is trimmed for validation. Password is not transformed.
9. It only checks format and required fields; only a trusted Authentication service verifies credentials.
10. It allows a future owner to inject an approved async action while the current UI remains disconnected and cannot create a session.
