import { z } from "zod";
import { userTransitionActionSchema } from "@/api/admin/contracts/user-management.schema";

export const transitionFormSchema = z.object({
  action: userTransitionActionSchema,
  caseId: z.string().uuid("Chọn vụ việc đang mở liên quan."),
  reason: z.string().trim().min(10, "Lý do cần ít nhất 10 ký tự.").max(1000, "Lý do tối đa 1000 ký tự."),
  expiresAt: z.string().optional(),
}).superRefine(({ action, expiresAt }, context) => {
  if (!expiresAt) return;
  if (action !== "SUSPEND") {
    context.addIssue({ code: "custom", path: ["expiresAt"], message: "Thời hạn chỉ áp dụng khi tạm khóa." });
  } else if (!Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now()) {
    context.addIssue({ code: "custom", path: ["expiresAt"], message: "Thời điểm mở lại phải ở tương lai." });
  }
}).transform(({ action, caseId, reason, expiresAt }) => ({
  action,
  caseId,
  reason,
  ...(expiresAt ? { expiresAt: new Date(expiresAt).toISOString() } : {}),
}));

export type TransitionFormInput = z.input<typeof transitionFormSchema>;
export type TransitionFormValues = z.output<typeof transitionFormSchema>;
