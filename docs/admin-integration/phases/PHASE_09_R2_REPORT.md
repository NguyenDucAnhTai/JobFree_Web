# Phase 09 R2 — Financial Safety Hotfix

**Task:** `JOBFREE_ADMIN_FULL_API_INTEGRATION_V2_P09_R2`
**State:** `REVIEW_REQUIRED`
**Scope:** FIN-F11, FIN-F12, and FIN-F13 only. Unified Finance routes, six tabs, API mapping, module boundaries, and existing Backend blockers are preserved.

## Kết quả

| Finding | Kết quả | Thay đổi |
|---|---|---|
| FIN-F11 — Receipt status | **RESOLVED** | FIN-024/025 chỉ được xác nhận thành công khi receipt có `status=APPLIED`; giữ kiểm tra resource type/id, version và poll URL. Schema đã giới hạn status thành literal `APPLIED`; điều kiện dịch vụ kiểm tra tường minh. Response không đúng contract phát sinh `invalid-response`, nên mutation intent đi vào trạng thái chưa rõ kết quả thay vì bị xóa. |
| FIN-F12 — Inquiry lifecycle | **RESOLVED — fail-closed** | FIN-029 là command bất đồng bộ, trả HTTP 202 với Execution và `Location` trỏ tới resource execution. Response `UNKNOWN`/`PROCESSING` giữ nguyên intent accepted; không gửi inquiry lần nữa, không tạo key mới và không tự retry. UI hiện thông báo đang xử lý và nút tải lại chi tiết thủ công. Khi GET trả trạng thái cuối cùng với version mới hơn, các intent phù hợp mới được đối soát. |
| FIN-F13 — Generation-aware cleanup | **RESOLVED** | Mutation callback, eligibility cho execution, GET callback, lock và cleanup được ràng buộc với authorization generation. GET reconciliation còn kiểm tra cùng resource, terminal state, version lớn hơn expectedVersion, intent đã tồn tại trước khi GET bắt đầu, và không xóa intent đang pending lúc bắt đầu GET. |

## Bằng chứng Backend

Backend source được đọc từ snapshot `C:\Users\taing\OneDrive\Desktop\jobfree-admin-develop`; snapshot không có `.git`, do đó commit/provenance hiện tại chưa thể xác minh độc lập.

- `docs/API-CONTRACT_v2.md`, mục FIN-029: `POST /v1/internal/executions/{executionId}/inquiries`; success `202`, `Execution` trong data, `Location: /v1/internal/executions/{executionId}`, yêu cầu `Idempotency-Key` và `expectedVersion`. Hợp đồng chung quy định retry cùng logical intent dùng lại key/payload; lệnh mới là intent mới. FIN-029 chỉ tra theo `merchantRequestRef` gốc, không tạo chuyển khoản mới.
- `src/JobFreeAdmin.Application/Services/FinanceServices/ExecutionCommandService.cs`: `InquireAsync` chỉ cho state UNKNOWN/PROCESSING và qua `RunAsync`; helper trả `CommandOutcome.Accepted(...)`, nên inquiry là command bất đồng bộ, không phải GET đồng bộ.
- `src/JobFreeAdmin.Api/Endpoints/Finance/FinanceCommandEndpoints.cs`: FIN-029 đăng ký POST inquiry; không tìm thấy API poll riêng cho receipt. Hợp đồng dùng GET execution resource tại Location để tải lại trạng thái.
- `src/JobFreeAdmin.Application/Helpers/FinanceCommandClient.cs` và adapter/provider implementation trong snapshot hiện truy cập được không đủ để xác nhận chu kỳ hoàn tất hoặc chính sách gửi inquiry tiếp theo sau một accepted inquiry. Vì vậy thao tác tiếp theo vẫn fail-closed khi GET chưa trả trạng thái cuối.
- FIN-024/025 Backend proposal command trả receipt `APPLIED`; đây là điều kiện duy nhất được chấp nhận để báo hoàn tất cho các thao tác này.

## Kiểm tra tĩnh generation

Đã rà theo kịch bản yêu cầu: mutation đang dispatch ở generation G1 → authorization scope đổi làm generation tăng và intent/eligibility cũ bị dọn → scope cũ được khôi phục nhưng generation vẫn khác G1 → response mutation cũ trở về. Guard generation/current-intent ngăn response đó đổi status, xóa intent của scope hiện tại, gọi UI callbacks, hoặc cấp eligibility. Component actions được remount theo generation. Lock release chỉ tác động token/generation đã lấy.

GET detail/list có identity chứa generation; completion chỉ cập nhật state nếu request chưa abort và generation còn hiện hành. Reconciliation terminal execution cần version mới hơn expectedVersion và cùng resource; nó chỉ xóa intent đã có trước thời điểm bắt đầu GET, đồng thời bỏ qua các intent pending tại thời điểm đó. Vì vậy một GET cũ không xóa intent mới hoặc intent đang gửi.

## Phạm vi giữ nguyên

- FIN-F07 vẫn **BLOCKED**: không mở gửi historical READY execution khi chưa có bằng chứng provider/cross-session deduplication.
- Không thay đổi giới hạn MFA.
- FIN-022 và FIN-034 vẫn service-only.
- FIN-032, FIN-033, FIN-035, FIN-040 vẫn Backend-route blocked theo snapshot đã kiểm tra.
- Không thay đổi routes, tabs, sidebar, API mapping, auth foundation, Public, Backend, Database hoặc dependencies.
- Không chạy tests tự động; không gửi request tài chính thật.

## Validation

- `npm run build`: **PASS** — TypeScript, Landing và Admin build. Vite vẫn báo advisory chunk lớn hơn 500 kB.
- `npx eslint src/services/admin/finance-command.service.ts src/pages/admin-system/finance`: **PASS**.
- `npm run lint`: **FAIL** — 11 lỗi legacy trong `src/admin/**`; không sửa ngoài phạm vi.
- `git diff --check`: **PASS**.
- Automated tests: **NOT_RUN**, theo chỉ thị.

Runtime API, CORS, đăng nhập, browser rendering, provider outcome và financial mutations: `NOT_RUN`.
