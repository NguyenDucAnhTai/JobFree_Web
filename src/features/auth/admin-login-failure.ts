import type { AdminAuthFailureCode } from "./admin-auth.service.ts";

const failureMessages: Record<AdminAuthFailureCode, string> = {
  "invalid-credentials": "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra và thử lại.",
  "login-rejected": "Yêu cầu đăng nhập không được chấp nhận. Vui lòng kiểm tra thông tin và thử lại.",
  "service-unavailable": "Dịch vụ đăng nhập hiện chưa khả dụng. Vui lòng thử lại sau.",
  "authorization-unavailable": "Hệ thống chưa thể xác minh quyền truy cập. Vui lòng thử lại sau.",
  network: "Không thể kết nối đến hệ thống. Vui lòng thử lại.",
  "access-denied": "Tài khoản chưa được cấp quyền truy cập khu vực này.",
  "invalid-role": "Tài khoản chưa được cấu hình quyền truy cập hợp lệ. Vui lòng liên hệ quản trị viên.",
  "session-verification": "Không thể xác minh phiên đăng nhập. Vui lòng đăng nhập lại.",
  "logged-out-remotely": "Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại.",
};

export function getAdminLoginFailureMessage(error: unknown): string {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return "Không thể đăng nhập lúc này. Vui lòng thử lại.";
  }
  const code = error.code;
  if (typeof code !== "string" || !Object.hasOwn(failureMessages, code)) {
    return "Không thể đăng nhập lúc này. Vui lòng thử lại.";
  }
  const message = failureMessages[code as AdminAuthFailureCode];
  const traceId = "traceId" in error && typeof error.traceId === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(error.traceId)
    ? error.traceId
    : undefined;
  return traceId && ["authorization-unavailable", "session-verification", "service-unavailable"].includes(code)
    ? `${message} Mã hỗ trợ: ${traceId}`
    : message;
}
