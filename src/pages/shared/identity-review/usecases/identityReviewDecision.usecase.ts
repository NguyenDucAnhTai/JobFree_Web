import { AdminApiError } from "@/api/admin/adminApiClient.ts";
import type { IdentityReviewDecision } from "../models/identity-review.model.ts";

export type IdentityReviewDecisionContext = {
  actorId: string;
  authSubject: string;
  sessionId: string;
  submissionId: string;
  decision: IdentityReviewDecision;
  reason?: string;
};

export type IdentityReviewDecisionAttempt = IdentityReviewDecisionContext & {
  idempotencyKey: string;
};

export function sameIdentityReviewDecisionIntent(
  left: IdentityReviewDecisionAttempt,
  right: IdentityReviewDecisionContext,
) {
  return left.actorId === right.actorId
    && left.authSubject === right.authSubject
    && left.sessionId === right.sessionId
    && left.submissionId === right.submissionId
    && left.decision === right.decision
    && left.reason === right.reason;
}

export function createIdentityReviewDecisionLifecycle(
  generateKey: () => string = () => {
    if (typeof globalThis.crypto?.randomUUID !== "function") {
      throw new Error("Browser crypto.randomUUID is unavailable.");
    }
    return globalThis.crypto.randomUUID();
  },
) {
  let generation = 0;
  let attempt: IdentityReviewDecisionAttempt | null = null;
  let activeRequest: { requestId: number; controller: AbortController } | null = null;
  let status: "idle" | "submitting" | "uncertain" = "idle";

  return {
    begin(context: IdentityReviewDecisionContext) {
      if (activeRequest) return null;
      if (attempt && (status !== "uncertain" || !sameIdentityReviewDecisionIntent(attempt, context))) return null;

      if (!attempt) {
        const idempotencyKey = generateKey();
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)
          || idempotencyKey === "00000000-0000-0000-0000-000000000000") {
          throw new Error("A browser-generated UUID is required for an identity decision.");
        }
        attempt = { ...context, idempotencyKey };
      }

      const requestId = ++generation;
      const controller = new AbortController();
      activeRequest = { requestId, controller };
      status = "submitting";
      const currentAttempt = attempt;

      return {
        attempt: currentAttempt,
        signal: controller.signal,
        isCurrent(currentContext: Pick<IdentityReviewDecisionContext, "actorId" | "authSubject" | "sessionId">) {
          return status === "submitting"
            && generation === requestId
            && activeRequest?.requestId === requestId
            && !controller.signal.aborted
            && currentContext.actorId === currentAttempt.actorId
            && currentContext.authSubject === currentAttempt.authSubject
            && currentContext.sessionId === currentAttempt.sessionId;
        },
        markUncertain() {
          if (activeRequest?.requestId !== requestId) return;
          activeRequest = null;
          status = "uncertain";
        },
        clear() {
          if (activeRequest?.requestId !== requestId && status !== "uncertain") return;
          activeRequest?.controller.abort();
          activeRequest = null;
          attempt = null;
          status = "idle";
          generation += 1;
        },
      };
    },
    invalidate() {
      generation += 1;
      activeRequest?.controller.abort();
      activeRequest = null;
      attempt = null;
      status = "idle";
    },
    getState() {
      return { status, attempt };
    },
  };
}

export function getSafeIdentityReviewDecisionFailure(error: unknown): {
  kind: "definitive" | "conflict" | "uncertain";
  message: string;
} {
  if (!(error instanceof AdminApiError)) {
    return { kind: "uncertain", message: "Chưa xác định được kết quả xử lý. Hãy thử lại cùng quyết định hoặc tải lại danh sách." };
  }

  if (error.kind === "conflict") {
    const message = error.backendCode === "IDEMPOTENCY_KEY_REUSED"
      ? "Khóa yêu cầu đã được dùng cho nội dung khác. Không thể gửi lại với khóa mới từ màn hình này; hãy làm mới danh sách để đối chiếu."
      : "Hồ sơ có thể đã được xử lý hoặc có thay đổi đồng thời. Hãy làm mới danh sách trước khi tiếp tục.";
    return { kind: "conflict", message };
  }
  if (error.kind === "validation") {
    return { kind: "definitive", message: "Yêu cầu chưa hợp lệ. Hãy kiểm tra quyết định và lý do." };
  }
  if (error.kind === "authentication") {
    return { kind: "definitive", message: "Phiên xác thực đã thay đổi. Hãy xác thực lại rồi tải lại danh sách." };
  }
  if (error.kind === "forbidden") {
    return { kind: "definitive", message: "Tài khoản hiện tại không còn quyền xử lý hồ sơ này." };
  }
  if (error.kind === "not-found") {
    return { kind: "conflict", message: "Không tìm thấy hồ sơ trong phạm vi hiện tại. Hãy làm mới danh sách." };
  }
  if (error.kind === "rate-limited") {
    return { kind: "uncertain", message: "Yêu cầu đang bị giới hạn. Hãy chờ rồi chỉ thử lại cùng quyết định." };
  }
  if (error.kind === "cancelled") {
    return { kind: "uncertain", message: "Yêu cầu đã dừng ở giao diện; trạng thái xử lý phía máy chủ chưa được xác nhận." };
  }
  return { kind: "uncertain", message: "Chưa xác định được kết quả xử lý. Hãy thử lại cùng quyết định hoặc tải lại danh sách." };
}
