import { z } from "zod";
import { identityReviewRevealReasonSchema } from "@/api/admin/contracts/identity-review.schema";

export const identityReviewReasonFormSchema = z.object({ reason: identityReviewRevealReasonSchema });
export const identityReviewDecisionFormSchema = z.object({
  decision: z.enum(["approve", "reject"]).nullable(),
  reason: z.string(),
}).superRefine(({ decision, reason }, context) => {
  const normalized = reason.trim();
  if (!decision) context.addIssue({ code: "custom", path: ["decision"], message: "Hãy chọn phê duyệt hoặc từ chối." });
  if (decision === "reject" && normalized.length === 0) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Lý do từ chối là bắt buộc." });
  } else if (normalized.length > 0 && (normalized.length < 5 || normalized.length > 300)) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Lý do cần từ 5 đến 300 ký tự sau khi bỏ khoảng trắng." });
  }
}).transform(({ decision, reason }) => ({
  decision,
  ...(reason.trim() ? { reason: reason.trim() } : {}),
}));

export type IdentityReviewReasonFormInput = z.input<typeof identityReviewReasonFormSchema>;
export type IdentityReviewReasonFormValues = z.output<typeof identityReviewReasonFormSchema>;
export type IdentityReviewDecisionFormInput = z.input<typeof identityReviewDecisionFormSchema>;
export type IdentityReviewDecisionFormValues = z.output<typeof identityReviewDecisionFormSchema>;
