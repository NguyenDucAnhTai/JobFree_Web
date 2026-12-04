import type { UserItem, UserTransition } from "@/services/admin/user.service";

export const userStateLabels: Record<UserItem["state"], string> = {
  ACTIVE: "Đang hoạt động",
  SUSPENDED: "Tạm khóa",
  BLOCKED: "Đã chặn",
};
export const userStateVariants: Record<UserItem["state"], "success" | "warning" | "danger"> = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  BLOCKED: "danger",
};
export const verificationStateLabels: Record<UserItem["verificationState"], string> = {
  PENDING: "Chờ xác minh",
  IN_REVIEW: "Đang xem xét",
  NEEDS_INFORMATION: "Cần bổ sung thông tin",
  VERIFIED: "Đã xác minh",
  REJECTED: "Không đạt xác minh",
};
export const transitionActionLabels: Record<UserTransition["action"], string> = {
  SUSPEND: "Tạm khóa",
  BLOCK: "Chặn tài khoản",
  REACTIVATE: "Mở lại tài khoản",
};
