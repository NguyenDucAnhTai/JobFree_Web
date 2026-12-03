# Phase 01 Learning Guide — Shared Admin API Foundation

> Giải thích bằng tiếng Việt dựa trên source R1 hiện tại. Không có API nghiệp vụ Frontend nào được nối hoặc gọi trong Phase 01. Các ví dụ có nhãn **Minh họa** chỉ hướng dẫn cách dùng về sau.

## 1. What was implemented — Nội dung đã triển khai

Phase 01 tạo Admin Axios client dùng chung, cấu hình origin tách khỏi Public, ranh giới lấy token, kiểm tra URL/path, timeout/hủy, phân loại lỗi, DTO dùng chung cho envelope/pagination/problem/money và test adapter cục bộ. Wrapper Admin legacy chuyển tiếp sang client này. Không tạo service nghiệp vụ, không đổi đăng nhập, không gọi Backend thật.

### Kiến trúc

```mermaid
flowchart LR
  F[Admin feature future] -->|method, relative path, params/body, signal| C[adminApi]
  C --> O[Origin and path validation]
  C --> T[Token provider boundary]
  T -->|token or fail closed| C
  C --> A[Axios Admin client]
  A --> B[Configured Backend origin + /v1/internal]
  B -->|body or HTTP error| A
  A --> N[JSON parse and error normalization]
  N --> F
  P[Public API client] -. separate and unchanged .-> PC[src/api/axios.config.ts]
```

## 2. Important components — Thành phần và vai trò

| Source / function | Vì sao cần | Đã làm gì / khái niệm |
|---|---|---|
| `src/api/admin/adminApi.config.ts` — `adminApi`, `configureAdminTokenProvider`, `getAdminApiOrigin` | Cấu hình Admin phải tách Public và token không thuộc transport | Lazy shared client; yêu cầu `VITE_ADMIN_API_ORIGIN`; provider mặc định trả `null`. Dependency injection, fail closed. |
| `src/api/admin/adminApiClient.ts` — `validateOrigin`, `normalizePath` | Không để bearer token đi tới host/path do caller tùy ý truyền | Chỉ cho origin hợp lệ và endpoint tương đối; chặn URL ngoài, prefix trùng, traversal/encoded separator, control character, query và fragment. Trust-boundary validation. |
| `src/api/admin/adminApiClient.ts` — `createAdminApiClient`, `AdminApiClient.request` | Dùng chung timeout, header, body, params và cancellation | Axios hiện có, `withCredentials: false`, không tự retry. Single responsibility, reuse. |
| `src/api/admin/adminApiClient.ts` — `parseJsonResponse`, `normalizeError`, `AdminApiError` | Chuẩn hóa lỗi ở một biên và giữ thông tin hữu ích an toàn | Parse JSON theo content type; phân biệt response lỗi với JSON hỏng; giữ HTTP status, Backend code, trace ID, body/header trong object lỗi; message không hiển thị payload. Information minimization. |
| `src/api/admin/adminApi.types.ts` — envelope, pages, problem và money schema | Nhiều module cần dùng đúng wire primitives của Backend | Kiểu camelCase khớp DTO đã đọc; hai kiểu phân trang; tiền giữ chuỗi và kiểm tra int64. Contract-driven typing. |
| `src/api/admin/adminApiClient.test.mjs` — 15 test dùng Node/Axios adapter | Kiểm tra transport mà không gọi server | Kiểm tra request/error/path/cancel/money/envelope fixtures. Test seam; không thay thế Backend/E2E. |
| `src/admin/services/apiClient.ts` — `apiClient.fetch` | Giữ entry point legacy trong khi chuyển transport | Chuyển method/body/header/signal tới shared client; không tự đọc localStorage hoặc tạo idempotency key. Compatibility boundary. |

### Trích đoạn thực tế — token boundary

```ts
let tokenProvider: AdminTokenProvider = () => null;

export function configureAdminTokenProvider(provider: AdminTokenProvider): void {
  tokenProvider = provider;
  client = undefined;
}
```

`src/api/admin/adminApi.config.ts`: thay provider thì client lazy được tạo lại. Không có token mặc định nên request không được gửi. Thực tế dùng sau này: auth/session module được duyệt sẽ đăng ký provider. Hiện app chưa cấu hình provider, không có token lifecycle.

**Khái niệm:** dependency inversion; transport phụ thuộc một giao diện, không phụ thuộc chỗ lưu session.

## 3. How the shared client works — Luồng request

`src/api/admin/adminApiClient.ts` — `createAdminApiClient` tạo Axios instance với prefix `/v1/internal`, timeout 20 giây, cookies tắt và JSON parsing do client kiểm soát.

```ts
const response = await client.request<TResponse>({
  method: method as Method,
  url: safePath,
  params: config.params,
  data: config.data,
  headers,
  signal: config.signal,
  timeout: config.timeoutMs ?? DEFAULT_ADMIN_API_TIMEOUT_MS,
});
return parseJsonResponse(response) as TResponse;
```

Trước đó client xác minh path, đợi token provider, và có thể hủy ngay cả khi provider còn chờ. Token provider lỗi được đổi thành thông báo xác thực an toàn. Authorization luôn do client gắn; header caller không thể ghi đè. Axios ghép origin với prefix và serialize object body.

**Minh họa cách gọi (không phải feature đã tích hợp):**

```ts
const result = await adminApi.request<unknown>("GET", "session-context", { signal });
```

Đường dẫn thực tế có trong source Backend là `/v1/internal/session-context` (`AUTH-002`), nhưng Frontend chưa gọi route này và token provider hiện chưa được cấu hình. Generic `unknown` không xác nhận shape JSON.

**Khái niệm:** shared transport and explicit trust boundaries.

## 4. API configuration — Cấu hình origin

`src/api/admin/adminApi.config.ts` đọc `VITE_ADMIN_API_ORIGIN`, không dùng `VITE_API_URL` của Public. `.env.example` chỉ ghi tên biến, không đặt host giả. Origin phải là HTTPS; HTTP chỉ được bật cho loopback khi môi trường DEV cho phép. Không được có username/password, path, query hay fragment. Client sở hữu `/v1/internal`.

**Thực tế:** chưa có Backend URL được cấu hình trong task và chưa gửi request. Không đọc `.env`/secrets.

**Khái niệm:** environment configuration, least privilege.

## 5. Request/response types and pagination — Kiểu dữ liệu

`src/api/admin/adminApi.types.ts` định nghĩa `ApiEnvelope<T>` với `data` và `meta { traceId, generatedAt }`; `ApiCursorEnvelope<T>` dùng `page { nextCursor: string | null, hasMore, pageSize }`; `ApiPagedEnvelope<T>` dùng `page { page, pageSize, totalCount, totalPages }`. Các DTO khớp Backend `ApiEnvelope`, `ApiCursorEnvelope`, `ApiPagedEnvelope`, `ApiMeta`, `CursorPageDto`, `PageDto` và camelCase serialization.

Client vẫn trả body nguyên vẹn. Caller tự chọn kiểu envelope theo đúng endpoint; không tự động bóc `data` và không giả định mọi response có `page`. Text, empty 204 và các response không phải JSON không bị ép vào envelope.

**Khái niệm:** wire format, nullability, endpoint-specific response semantics.

## 6. Money precision — Độ chính xác tiền

Contract yêu cầu currency đúng literal `VND`; amount là chuỗi số nguyên canonical, không dấu `+`, không leading zero, không số thập phân, không dấu phân cách. `MoneyDto` là không âm từ `0` đến `9223372036854775807`; `SignedMoneyDto` theo C# `long`, từ `-9223372036854775808` đến `9223372036854775807`. Các schema dùng Zod đã cài, giữ nguyên amount dạng chuỗi và không chuyển qua JavaScript `number`.

`amountString` kiểm tra độ dài và regex trước khi gọi `BigInt`, sau đó bắt lỗi chuyển đổi để input sai luôn thành lỗi Zod thay vì exception thoát ra:

```ts
if (value.length > maxLength || !pattern.test(value)) return false;
try {
  return withinInt64(BigInt(value));
} catch {
  return false;
}
```

Regex kiểm tra định dạng; giới hạn BigInt kiểm tra đúng biên signed/unsigned int64. `BigInt` chỉ dùng bên trong phép kiểm tra, còn dữ liệu trả ra vẫn là chuỗi.

```ts
export type MoneyDto = z.infer<typeof MoneyDtoSchema>;
export type SignedMoneyDto = z.infer<typeof SignedMoneyDtoSchema>;
```

Test xác nhận chuỗi `9007199254740993` vẫn nguyên vẹn, Money từ chối số âm và cả hai loại từ chối vượt biên int64. Chưa tạo Finance service hoặc công thức tiền.

**Khái niệm:** exact representation; không dùng floating-point cho tiền.

## 7. Error handling — Chuẩn hóa lỗi

`AdminApiError` giữ `kind`, HTTP `status`, Axios `code`, `backendCode`, `traceId`, `responseData`, `responseHeaders`. Các nhóm gồm validation (400/422), authentication (401), forbidden (403), not-found (404), conflict (409), rate-limit (429), server (5xx) và `dependency-unavailable` (503).

Backend Problem Details dùng `type`, `title`, `status`, `detail`, `instance`, `code`, `traceId`, tùy lỗi có `errors`/`currentVersion`. Lỗi JSON có content-type JSON nhưng body sai cú pháp được xếp `invalid-response`, kể cả khi HTTP status là 500; 5xx có JSON hợp lệ vẫn giữ status và phân loại server/dependency. Message người dùng không đưa raw response vào. Chưa có logout tự động khi 403, token refresh hay replay request.

**Khái niệm:** error boundary, diagnostic traceability, no sensitive detail in UI.

## 8. Timeout, cancellation and retries — Timeout và hủy

Timeout mặc định là 20 giây, có thể thay cho request; `AbortSignal` truyền tới Axios và cũng hủy lúc chờ token. Không request nào tự retry. Không gắn Idempotency-Key toàn cục; mutation chỉ dùng khóa theo hợp đồng của endpoint.

`src/api/admin/adminApiClient.test.mjs` xác nhận cancel trong lúc token provider pending không phát request và một POST lỗi không bị gửi lại. Adapter không mô phỏng thời gian mạng hoặc xác nhận server chưa xử lý mutation khi client timeout.

**Khái niệm:** cancellation propagation, at-most-once client dispatch (không phải bảo đảm server xử lý đúng một lần).

## 9. Existing code reused — Code được tái sử dụng

- Axios và Zod đã có trong `package.json`; không cài dependency.
- `src/api/axios.config.ts` và Public API giữ nguyên, do cookie/origin boundary khác.
- `src/admin/services/apiClient.ts` vẫn xuất `apiClient.fetch` và `ApiError`, nhưng chuyển qua shared client.
- Không tìm thấy call site `apiClient.fetch` trong source lúc audit. Wrapper nhận `RequestInit` nhưng chỉ truyền method, body, headers và signal; các tùy chọn như `cache`, `credentials` hoặc `redirect` không được chuyển. Đây là giới hạn tương thích cần lưu ý nếu xuất hiện caller mới.

## 10. Future feature integration — Tích hợp API mới

1. Đối chiếu method/path, capability, scope, query/body, envelope, lỗi, pagination, tiền, idempotency với contract hiện hành và Backend source.
2. Xác nhận route có trong snapshot; route registration chưa chứng minh service hoàn chỉnh hoặc runtime.
3. Đặt schema/service ở feature sở hữu endpoint; chỉ đưa wire primitive dùng chung vào `src/api/admin/`.
4. Gọi `adminApi.request` với relative path, `signal`, params/body; không tự nối host/prefix hay gắn token.
5. Parse response bằng schema endpoint đã duyệt; generic TypeScript không runtime-validate.
6. Kiểm tra loading/empty/error, capability/scope denial, cancellation, mutation/idempotency và tiền khi thích hợp.
7. Chạy test/build/lint và chỉ cập nhật inventory khi đúng trạng thái FE/runtime.

### End-to-end walkthrough (minh họa, chưa triển khai)

`AUTH-002` có trong source Backend. Khi Phase 02 được duyệt, auth owner sẽ cung cấp token provider đã được tích hợp; một service tương lai gọi `adminApi.request<unknown>("GET", "session-context", {signal})`, rồi validate với schema session được tạo từ DTO Backend. Không có schema/session service đó trong Phase 01. Sau này chỉ khi token, quyền, route và môi trường được kiểm tra mới được đánh dấu tích hợp; ví dụ này không phải bằng chứng request đã chạy.

**Khái niệm:** vertical slice, source of truth, runtime evidence.

## 11. API request sequence

```mermaid
sequenceDiagram
  participant F as Admin feature
  participant C as adminApi
  participant G as Origin/path guard
  participant T as Token provider
  participant A as Axios
  participant B as Backend
  F->>C: request(method, relativePath, config)
  C->>G: validate origin and path
  G-->>C: safe path
  C->>T: request current token
  alt cancelled or token unavailable
    T-->>C: abort, null, or provider error
    C-->>F: safe cancelled/authentication error; no network dispatch
  else token available
    T-->>C: token
    C->>A: Bearer + params/body + timeout/signal
    A->>B: configured origin + /v1/internal/path
    B-->>A: response body/status
    A-->>C: JSON/text/empty or transport error
    C->>C: parse JSON and normalize Backend error fields
    C-->>F: raw body or AdminApiError
  end
```

## 12. Debugging — Gỡ lỗi API

1. Kiểm tra đúng `VITE_ADMIN_API_ORIGIN`; không chia sẻ giá trị secret.
2. Đọc `AdminApiError.kind`, `status`, `backendCode`, `traceId`; không in token hay raw payload nhạy cảm.
3. So method, path tương đối, query và body với contract.
4. Xem provider có được cấu hình và request bị hủy/timeout trước dispatch không.
5. Kiểm tra role/capability/scope ở Backend; 403 không có nghĩa là session hết hạn.
6. Không phát lại mutation khi kết quả chưa rõ; làm theo truy vấn trạng thái/idempotency của endpoint.
7. Tái hiện bằng adapter cục bộ, chạy test và build/lint; runtime chỉ dùng môi trường được duyệt.

## 13. Phase 02/16 session lifecycle carry-forward

Các mục sau là yêu cầu kiểm chứng tương lai, không phải hành vi đã triển khai hoặc đã runtime-verified trong Phase 01 R2: logout trong lúc token request đang chờ; account switching và response cũ; session-scoped cache cleanup; token hết hạn/thu hồi; browser redirect; Authorization qua cross-origin; và hủy các request thuộc session cũ. Chúng thuộc Phase 02 hoặc Phase 16; R2 không thêm Supabase, refresh hay auth lifecycle.

## Practical exercises — Bài tập

1. Thêm path thử nghiệm và giải thích từng trường hợp `normalizePath` từ chối.
2. Tạo adapter trả Problem Details 403, xác nhận `backendCode`/`traceId` được giữ và message không lộ body.
3. Hủy `AbortController` khi token provider pending; chứng minh adapter không nhận request.
4. Kiểm tra các biên min/max int64 cho cả Money và SignedMoney mà không dùng `Number`.
5. Dựa trên một contract endpoint đã duyệt, mô tả service, response schema, quyền, cancellation và retry/idempotency tests; không tích hợp feature thật trong bài tập.

## Technical review questions — Câu hỏi

1. Vì sao Public và Admin có cấu hình client riêng?
2. Khi nào token provider chạy và điều gì xảy ra nếu nó trả `null`?
3. Những kiểu URL/path nào bị chặn trước khi gắn bearer token?
4. Type generic `request<T>` có xác thực body runtime không?
5. Cursor page khác page-number pagination thế nào?
6. Vì sao Money amount là chuỗi và SignedMoney tách riêng?
7. Một 503 `ERR_BAD_RESPONSE` khác JSON hỏng ở HTTP 500 thế nào?
8. Vì sao không tự logout khi gặp 403?
9. Vì sao không retry mutation khi client timeout?
10. Cần bằng chứng gì trước khi đánh dấu endpoint đã tích hợp/runtime verified?

## Suggested answers — Gợi ý trả lời

1. Origin, credential/cookie policy và token boundary khác nhau; tách giúp tránh gửi token nhầm API.
2. Sau khi path hợp lệ; `null` đóng request trước khi network dispatch.
3. URL tuyệt đối/external, protocol-relative, prefix lặp, traversal/encoded separator, control characters, query, fragment, backslash và path không tương đối.
4. Không. Generic chỉ giúp compile; response schema endpoint cần validate runtime.
5. Cursor dùng `nextCursor`, `hasMore`, `pageSize`; page-number dùng `page`, `pageSize`, `totalCount`, `totalPages`.
6. Chuỗi giữ chính xác int64; Money không âm, SignedMoney cho phép âm theo contract.
7. 503 với JSON hợp lệ giữ status, Backend code/trace và được gắn dependency-unavailable; JSON sai cú pháp có code invalid-response và vẫn giữ status nếu có.
8. 403 thường là capability/scope; session lifecycle và đăng xuất do auth flow được duyệt quản lý.
9. Server có thể đã xử lý lệnh dù client không nhận kết quả; retry có thể lặp tác động.
10. Contract và source route/service phù hợp, DTO/permission/scope tests, FE caller thực, cùng runtime/E2E evidence cho đúng môi trường.

## Evidence boundaries

- **Implemented in Frontend:** shared Admin transport/configuration, token-provider seam (not configured by app), origin/path checks, timeout/cancellation, JSON/text/empty response handling, error normalization, shared envelope/pagination/problem/money primitives, legacy wrapper and 15 local adapter/schema tests.
- **Backend source inspected:** 157/178 business route IDs, AUTH-002 DTO/route/service, three role IDs/23 capabilities, Case scope, response/error/money definitions. Backend tests were read only.
- **Illustrative only:** feature service and AUTH-002 call walkthrough; no feature API service or session DTO/schema was added.
- **Future work:** auth/session lifecycle, configuring the provider, endpoint-specific DTOs/services, runtime/E2E verification, Phase 02 and beyond.
- **Unavailable/unverified:** source archive commit authenticity, live Backend behavior/database grants, redirect behavior in an actual browser, and production credentials/configuration.
