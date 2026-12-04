import type { JobAssignment, JobItem, JobState, JobTab } from "@/api/admin/contracts/job-management.schema";

export const jobTabs: readonly { key: JobTab; label: string }[] = [
  { key: "ALL", label: "Tất cả" }, { key: "WAITING", label: "Chờ xử lý" }, { key: "MATCHED", label: "Đã ghép" },
  { key: "IN_PROGRESS", label: "Đang diễn ra" }, { key: "COMPLETED", label: "Đã hoàn tất" }, { key: "CANCELLED", label: "Đã hủy" }, { key: "DISPUTED", label: "Có tranh chấp" },
];
export const jobStateLabels: Record<JobState, string> = {
  DRAFT: "Bản nháp", PAYMENT_PENDING: "Chờ thanh toán", OPEN: "Đang mở", MATCHING: "Đang tìm Worker", ASSIGNED: "Đã phân công", IN_PROGRESS: "Đang diễn ra",
  COMPLETION_SUBMITTED: "Chờ xác nhận hoàn tất", COMPLETED_CONFIRMED: "Đã xác nhận hoàn tất", CANCELLED: "Đã hủy", DISPUTED: "Có tranh chấp",
};
export const paymentLabels: Record<JobItem["paymentState"], string> = { CREATED: "Chưa khởi tạo", PENDING: "Đang xử lý", PAID_CONFIRMED: "Đã xác nhận thanh toán", EXPIRED: "Hết hạn", FAILED: "Thất bại" };
export const fundsLabels: Record<JobItem["fundsState"], string> = { NOT_FUNDED: "Chưa ghi nhận quỹ", FUNDS_LOCKED: "Quỹ đã khóa", RELEASE_ELIGIBLE: "Đủ điều kiện giải ngân", ON_HOLD: "Đang tạm giữ", RELEASED: "Đã giải ngân", REFUND_PENDING: "Đang hoàn tiền", REFUNDED: "Đã hoàn tiền" };
export const assignmentLabels: Record<JobAssignment["state"], string> = { OFFERED: "Đã gửi đề nghị", ACCEPTED: "Worker đã nhận", DECLINED: "Worker từ chối", EXPIRED: "Đề nghị hết hạn", CANCELLED: "Đã thu hồi", ASSIGNED: "Đã phân công" };
export const availabilityLabels: Record<string, string> = { AVAILABLE: "Có thể nhận ca", BUSY: "Đang bận", OFFLINE: "Ngoại tuyến", UNKNOWN: "Chưa rõ" };
