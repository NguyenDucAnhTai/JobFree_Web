import assert from "node:assert/strict";
import test from "node:test";
import { getAdminLoginFailureMessage } from "./admin-login-failure.ts";

test("shows safe Vietnamese messages for each authentication failure stage", () => {
  assert.equal(getAdminLoginFailureMessage({ code: "invalid-credentials" }), "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra và thử lại.");
  assert.equal(getAdminLoginFailureMessage({ code: "authorization-unavailable" }), "Hệ thống chưa thể xác minh quyền truy cập. Vui lòng thử lại sau.");
  assert.equal(getAdminLoginFailureMessage({ code: "session-verification" }), "Không thể xác minh phiên đăng nhập. Vui lòng đăng nhập lại.");
  assert.equal(getAdminLoginFailureMessage({ code: "access-denied" }), "Tài khoản chưa được cấp quyền truy cập khu vực này.");
  assert.equal(getAdminLoginFailureMessage({ code: "service-unavailable" }), "Dịch vụ đăng nhập hiện chưa khả dụng. Vui lòng thử lại sau.");
  assert.equal(getAdminLoginFailureMessage({ code: "network" }), "Không thể kết nối đến hệ thống. Vui lòng thử lại.");
  assert.equal(getAdminLoginFailureMessage({ code: "invalid-role" }), "Tài khoản chưa được cấu hình quyền truy cập hợp lệ. Vui lòng liên hệ quản trị viên.");
});

test("shows only a sanitized Backend trace ID and never raw error text", () => {
  assert.equal(
    getAdminLoginFailureMessage({ code: "authorization-unavailable", traceId: "b818f0724c402b815b769c63f86d05bc", message: "private stack detail" }),
    "Hệ thống chưa thể xác minh quyền truy cập. Vui lòng thử lại sau. Mã hỗ trợ: b818f0724c402b815b769c63f86d05bc",
  );
  assert.equal(getAdminLoginFailureMessage({ code: "authorization-unavailable", traceId: "<script>" }), "Hệ thống chưa thể xác minh quyền truy cập. Vui lòng thử lại sau.");
  assert.equal(getAdminLoginFailureMessage({ code: "unknown", message: "secret" }), "Không thể đăng nhập lúc này. Vui lòng thử lại.");
});
