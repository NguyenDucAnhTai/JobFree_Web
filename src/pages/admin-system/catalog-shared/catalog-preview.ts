import type { ImpactPreviewRecord } from "./catalog.types";

export function catalogActivationBlocker({
  preview,
  resourceId,
  versionId,
  aggregateVersion,
  effectiveAt,
  now,
  authorizationCurrent,
  policyBlockReason,
}: {
  preview: ImpactPreviewRecord | null;
  resourceId: string;
  versionId: string;
  aggregateVersion: number;
  effectiveAt: string;
  now: number;
  authorizationCurrent: boolean;
  policyBlockReason?: string;
}): string | null {
  if (!authorizationCurrent) return "Quyền quản lý đã thay đổi; hãy tải lại dữ liệu.";
  if (policyBlockReason) return policyBlockReason;
  if (!preview) return "Cần xem trước tác động trước khi tiếp tục.";
  if (preview.resourceId !== resourceId || preview.versionId !== versionId || preview.resourceVersion !== aggregateVersion) {
    return "Bản xem trước không còn khớp với tài nguyên hoặc phiên bản hiện tại.";
  }
  if (Date.parse(preview.effectiveAt) !== Date.parse(effectiveAt)) return "Thời điểm hiệu lực đã thay đổi; hãy xem trước lại.";
  if (Date.parse(preview.expiresAt) <= now) return "Bản xem trước đã hết hạn; hãy xem trước lại.";
  if (preview.committedJobsRepriced) return "Bản xem trước cho biết có ca đã chốt bị ảnh hưởng; chưa thể kích hoạt an toàn.";
  if (preview.affectedFutureCount === null) return "Backend chưa xác định số ca tương lai bị ảnh hưởng; chưa thể kích hoạt an toàn.";
  if (preview.warnings.length) return "Bản xem trước có cảnh báo chưa thể xác minh an toàn; chưa thể kích hoạt.";
  return null;
}
