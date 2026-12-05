import { AdminApiError } from "@/api/admin/adminApiClient";

export type JobMutationIntent<TAction extends string, TPayload> = Readonly<{
  actorScope: string;
  actorId: string;
  jobId: string;
  assignmentId?: string;
  action: TAction;
  reason: string;
  expectedVersion: number;
  workerId?: string;
  availabilityVersion?: number;
  matchingRuleVersion?: string;
  key: string;
  payload: Readonly<TPayload>;
  createdAt: string;
}>;

export type MutationFailure = "definitive" | "uncertain";

export function isIdempotencyConflict(error: unknown): boolean {
  return error instanceof AdminApiError && ["IDEMPOTENCY_KEY_REUSED", "IDEMPOTENCY_CONFLICT"].includes(error.backendCode ?? "");
}

export function classifyMutationFailure(error: unknown, isReplay: boolean): MutationFailure {
  if (isReplay) return "uncertain";
  if (!(error instanceof AdminApiError)) return "uncertain";
  if ([400, 401, 403, 404, 409, 412, 422].includes(error.status ?? -1)) return "definitive";
  return "uncertain";
}

export function createJobMutationIntent<TAction extends string, TPayload extends object>(input: Omit<JobMutationIntent<TAction, TPayload>, "payload" | "createdAt"> & { payload: TPayload }): JobMutationIntent<TAction, TPayload> {
  return Object.freeze({ ...input, payload: Object.freeze({ ...input.payload }), createdAt: new Date().toISOString() });
}

export function getMutationFailureMessage(error: AdminApiError): string {
  if (error.status === 401) return "Phiên quản trị không còn hợp lệ.";
  if (error.status === 403) return "Tài khoản không có quyền thực hiện thao tác này.";
  if (error.status === 404) return "Ca làm hoặc đề nghị không còn tồn tại.";
  if (error.status === 409 || error.status === 412) return "Dữ liệu đã đổi hoặc yêu cầu bị xung đột. Hãy tải lại trạng thái trước khi tạo thao tác mới.";
  if (error.status === 400 || error.status === 422) return "Backend từ chối thông tin hoặc trạng thái hiện tại của thao tác.";
  if (error.status === 429) return "Backend giới hạn yêu cầu; kết quả lệnh cần được đối soát trước khi tiếp tục.";
  return "Chưa xác nhận được kết quả. Giữ nguyên yêu cầu hiện tại và dùng đúng chức năng đối soát.";
}
