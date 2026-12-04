import { useEffect, useRef, useState, type FormEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import { formatAdminDateTime } from "../../components/admin";
import { AdminDialog } from "../../components/admin/AdminDialog";
import { AdminFormActions, AdminFormField } from "../../components/admin/AdminFormField";
import { Button } from "../../components/ui/button";
import { Textarea } from "../../components/ui/admin-controls";
import type { IdentityReviewItem } from "./identity-review.api";
import { identityReviewApi, identityReviewRevealReasonSchema, type IdentityReviewDecision } from "./identity-review.api";
import {
  createIdentityReviewDecisionLifecycle,
  getSafeIdentityReviewDecisionFailure,
  type IdentityReviewDecisionContext,
} from "./identity-review.decision";
import {
  getIdentityRevealRemainingMs,
  getSafeIdentityRevealFailure,
  IDENTITY_REVEAL_DISPLAY_MS,
  createIdentityRevealAttemptLifecycle,
  createIdentityRevealTimer,
} from "./identity-review.reveal";
import { canRevealIdentityReview } from "./identity-review.pagination";
import { isCurrentAuthorization, useAuthStore } from "../../stores";

const reasonFormSchema = z.object({ reason: identityReviewRevealReasonSchema });
type ReasonFormInput = z.input<typeof reasonFormSchema>;
type ReasonFormValues = z.output<typeof reasonFormSchema>;
const decisionFormSchema = z.object({
  decision: z.enum(["approve", "reject"]).nullable(),
  reason: z.string(),
}).superRefine(({ decision, reason }, context) => {
  const normalized = reason.trim();
  if (!decision) {
    context.addIssue({ code: "custom", path: ["decision"], message: "Hãy chọn phê duyệt hoặc từ chối." });
  }
  if (decision === "reject" && normalized.length === 0) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Lý do từ chối là bắt buộc." });
  } else if (normalized.length > 0 && (normalized.length < 5 || normalized.length > 300)) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Lý do cần từ 5 đến 300 ký tự sau khi bỏ khoảng trắng." });
  }
}).transform(({ decision, reason }) => ({
  decision,
  ...(reason.trim() ? { reason: reason.trim() } : {}),
}));
type DecisionFormInput = z.input<typeof decisionFormSchema>;
type DecisionFormValues = z.output<typeof decisionFormSchema>;
type DecisionStage = "idle" | "editing" | "confirming" | "submitting" | "uncertain" | "conflict";
const statusLabels: Record<IdentityReviewItem["status"], string> = {
  pending_review: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
};

export function IdentityReviewRevealDialog({
  item,
  open,
  scope,
  getCurrentScope,
  isActionable,
  onOpenChange,
  onRefresh,
  onDecisionConfirmed,
}: {
  item: IdentityReviewItem;
  open: boolean;
  scope: string;
  getCurrentScope: () => string;
  isActionable: boolean;
  onOpenChange: (open: boolean) => void;
  onRefresh: () => void;
  onDecisionConfirmed: (decision: IdentityReviewDecision) => void;
}) {
  const [view, setView] = useState<"masked" | "reason" | "pending" | "revealed" | "failed" | "hidden" | "expired">("masked");
  const [revealed, setRevealed] = useState<{ fullName: string; idNumber: string; dateOfBirth: string } | null>(null);
  const [failure, setFailure] = useState<{ message: string; traceId?: string; refreshQueue?: boolean } | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(60);
  const [decisionStage, setDecisionStage] = useState<DecisionStage>("idle");
  const [decisionFailure, setDecisionFailure] = useState<string | null>(null);
  const decisionLifecycle = useRef(createIdentityReviewDecisionLifecycle());
  const decisionLease = useRef<ReturnType<typeof decisionLifecycle.current.begin> | null>(null);
  const attemptLifecycle = useRef(createIdentityRevealAttemptLifecycle());
  const revealTimer = useRef(createIdentityRevealTimer());
  const revealGeneration = useRef(0);
  const deadline = useRef<number | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReasonFormInput, unknown, ReasonFormValues>({
    resolver: zodResolver(reasonFormSchema),
    mode: "onSubmit",
    defaultValues: { reason: "" },
  });
  const reason = useWatch({ control, name: "reason", defaultValue: "" });
  const decisionForm = useForm<DecisionFormInput, unknown, DecisionFormValues>({
    resolver: zodResolver(decisionFormSchema),
    mode: "onSubmit",
    defaultValues: { decision: null, reason: "" },
  });
  const decisionValue = useWatch({ control: decisionForm.control, name: "decision", defaultValue: null });
  const decisionReason = useWatch({ control: decisionForm.control, name: "reason", defaultValue: "" });

  useEffect(() => () => {
    attemptLifecycle.current.invalidate();
    decisionLifecycle.current.invalidate();
    revealGeneration.current += 1;
    deadline.current = null;
    revealTimer.current.clear();
  }, []);

  useEffect(() => {
    if (expiresAt === null) return;
    const timer = revealTimer.current;
    const generation = revealGeneration.current;
    const currentDeadline = expiresAt;
    const updateDeadline = () => {
      if (generation !== revealGeneration.current || deadline.current !== currentDeadline) return;
      const remaining = getIdentityRevealRemainingMs(currentDeadline);
      setRemainingSeconds(Math.ceil(remaining / 1000));
      if (remaining === 0) {
        timer.clear();
        deadline.current = null;
        revealGeneration.current += 1;
        setRevealed(null);
        setExpiresAt(null);
        setView("expired");
        return;
      }
      timer.schedule(updateDeadline, Math.min(1000, remaining));
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") updateDeadline();
    };
    timer.schedule(updateDeadline, Math.min(1000, getIdentityRevealRemainingMs(currentDeadline)));
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      timer.clear();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [expiresAt]);

  async function reveal(values: ReasonFormValues) {
    if (!canRevealIdentityReview(item.status)) return;
    if (getCurrentScope() !== scope) {
      setFailure({ message: "Phiên đăng nhập hoặc quyền truy cập đã thay đổi. Hãy tải lại trang trước khi tiếp tục." });
      setView("failed");
      return;
    }

    const attempt = attemptLifecycle.current.begin(scope);
    if (!attempt) return;
    setFailure(null);
    setView("pending");
    try {
      const data = await identityReviewApi.reveal(item.submissionId, values.reason, attempt.signal);
      if (!attempt.isCurrent(getCurrentScope())) return;
      setRevealed(data);
      reset({ reason: "" });
      const expires = Date.now() + IDENTITY_REVEAL_DISPLAY_MS;
      revealGeneration.current += 1;
      deadline.current = expires;
      setExpiresAt(expires);
      setRemainingSeconds(60);
      setView("revealed");
    } catch (error: unknown) {
      if (attempt.signal.aborted || (error instanceof AdminApiError && error.kind === "cancelled")) return;
      if (!attempt.isCurrent(getCurrentScope())) return;
      setFailure(getSafeIdentityRevealFailure(error));
      setView("failed");
    } finally {
      attemptLifecycle.current.finish(attempt.id);
    }
  }

  function submitReveal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleSubmit(reveal)(event);
  }

  function hide(nextView: "hidden" | "masked") {
    attemptLifecycle.current.invalidate();
    revealGeneration.current += 1;
    deadline.current = null;
    revealTimer.current.clear();
    setRevealed(null);
    setExpiresAt(null);
    setFailure(null);
    reset({ reason: "" });
    setView(nextView);
  }

  function clearRevealForDecision() {
    attemptLifecycle.current.invalidate();
    revealGeneration.current += 1;
    deadline.current = null;
    revealTimer.current.clear();
    setRevealed(null);
    setExpiresAt(null);
    reset({ reason: "" });
    setView("masked");
  }

  function beginDecisionEditing(decision: IdentityReviewDecision) {
    if (!canRevealIdentityReview(item.status) || view === "pending" || decisionStage !== "idle") return;
    clearRevealForDecision();
    decisionForm.reset({ decision, reason: "" });
    decisionForm.clearErrors();
    setDecisionFailure(null);
    setDecisionStage("editing");
  }

  function currentDecisionContext(decision: IdentityReviewDecision, normalizedReason?: string): IdentityReviewDecisionContext | null {
    const state = useAuthStore.getState();
    const user = state.user;
    if (!user || !isCurrentAuthorization(state.status, user) || !state.hasCapability("verification.review")) return null;
    return {
      actorId: user.id,
      authSubject: user.authSubject,
      sessionId: user.sessionId,
      submissionId: item.submissionId,
      decision,
      ...(normalizedReason ? { reason: normalizedReason } : {}),
    };
  }

  function contextScope(context: IdentityReviewDecisionContext | null) {
    return context ? `${context.actorId}:${context.authSubject}:${context.sessionId}` : "";
  }

  async function sendDecision(lease: NonNullable<ReturnType<typeof decisionLifecycle.current.begin>>) {
    const attempt = lease.attempt;
    const current = currentDecisionContext(attempt.decision, attempt.reason);
    if (!current || contextScope(current) !== scope || !lease.isCurrent(current)) {
      lease.clear();
      decisionLease.current = null;
      setDecisionFailure("Phiên đăng nhập hoặc quyền xử lý đã thay đổi. Hãy làm mới danh sách trước khi tiếp tục.");
      setDecisionStage("conflict");
      return;
    }

    setDecisionStage("submitting");
    setDecisionFailure(null);
    try {
      const result = await identityReviewApi.decide(
        attempt.submissionId,
        { decision: attempt.decision, ...(attempt.reason ? { reason: attempt.reason } : {}) },
        attempt.idempotencyKey,
        lease.signal,
      );
      const latestContext = currentDecisionContext(attempt.decision, attempt.reason);
      if (!lease.isCurrent(latestContext ?? { actorId: "", authSubject: "", sessionId: "" })) return;
      const confirmedDecision: IdentityReviewDecision = result.status === "approved" ? "approve" : "reject";
      lease.clear();
      decisionLease.current = null;
      clearRevealForDecision();
      decisionForm.reset({ decision: null, reason: "" });
      setDecisionStage("idle");
      onOpenChange(false);
      onDecisionConfirmed(confirmedDecision);
    } catch (error: unknown) {
      if (lease.signal.aborted) return;
      const latestContext = currentDecisionContext(attempt.decision, attempt.reason);
      if (!lease.isCurrent(latestContext ?? { actorId: "", authSubject: "", sessionId: "" })) return;
      const failure = getSafeIdentityReviewDecisionFailure(error);
      setDecisionFailure(failure.message);
      if (failure.kind === "uncertain") {
        lease.markUncertain();
        setDecisionStage("uncertain");
        return;
      }
      lease.clear();
      decisionLease.current = null;
      setDecisionStage(failure.kind === "conflict" || !(error instanceof AdminApiError) || error.kind !== "validation" ? "conflict" : "editing");
    }
  }

  function continueToDecisionConfirmation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void decisionForm.handleSubmit((values) => {
      if (!values.decision || decisionStage !== "editing") return;
      clearRevealForDecision();
      setDecisionFailure(null);
      setDecisionStage("confirming");
    })(event);
  }

  async function confirmDecision() {
    if (decisionStage !== "confirming" || !currentPageFreshForDecision()) return;
    const parsed = decisionFormSchema.safeParse(decisionForm.getValues());
    if (!parsed.success || !parsed.data.decision) {
      await decisionForm.trigger();
      return;
    }
    const context = currentDecisionContext(parsed.data.decision, parsed.data.reason);
    if (!context || contextScope(context) !== scope) {
      setDecisionFailure("Phiên đăng nhập hoặc quyền xử lý đã thay đổi. Hãy làm mới danh sách trước khi tiếp tục.");
      setDecisionStage("conflict");
      return;
    }
    try {
      const lease = decisionLifecycle.current.begin(context);
      if (!lease) return;
      decisionLease.current = lease;
      await sendDecision(lease);
    } catch {
      setDecisionFailure("Không thể tạo mã xác nhận an toàn trên thiết bị này. Quyết định chưa được gửi.");
      setDecisionStage("editing");
    }
  }

  async function retryUncertainDecision() {
    if (decisionStage !== "uncertain" || !decisionLease.current) return;
    const previous = decisionLease.current.attempt;
    const current = currentDecisionContext(previous.decision, previous.reason);
    if (!current || contextScope(current) !== scope) {
      decisionLifecycle.current.invalidate();
      decisionLease.current = null;
      setDecisionFailure("Phiên đăng nhập hoặc quyền xử lý đã thay đổi. Hãy làm mới danh sách để đối chiếu.");
      setDecisionStage("conflict");
      return;
    }
    const lease = decisionLifecycle.current.begin(current);
    if (!lease) return;
    decisionLease.current = lease;
    await sendDecision(lease);
  }

  function currentPageFreshForDecision() {
    return isActionable && canRevealIdentityReview(item.status) && getCurrentScope() === scope;
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && (decisionStage === "uncertain" || decisionStage === "conflict")) {
      onRefresh();
    }
    onOpenChange(nextOpen);
  }

  const reasonError = errors.reason?.message;

  return (
    <AdminDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Thông tin xác minh"
      description="Thông tin cá nhân được che để bảo vệ quyền riêng tư của người dùng."
      dismissible={decisionStage !== "submitting"}
    >
      <div className="space-y-5">
        <section aria-label="Thông tin đã che">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Tên tài khoản" value={item.accountFullNameMasked} />
            <Detail label="Họ tên trên CCCD" value={item.idFullNameMasked} />
            <Detail label="Số CCCD" value={item.maskedIdNumber} />
            <Detail label="Ngày sinh" value={item.dateOfBirthMasked} />
            <Detail label="Đối tượng" value={item.role === "worker" ? "Người lao động" : "Nhà tuyển dụng"} />
            <Detail label="Ngày gửi" value={formatAdminDateTime(item.submittedAt)} />
            <Detail label="Trạng thái" value={statusLabels[item.status]} />
            {item.decidedAt && <Detail label="Thời điểm xử lý" value={formatAdminDateTime(item.decidedAt)} />}
          </dl>
        </section>

        {decisionStage === "idle" && view === "revealed" && revealed && (
          <section aria-label="Thông tin cá nhân đầy đủ" className="space-y-4 rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-4">
            <div className="flex items-start gap-3">
              <Eye aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--admin-warning)]" size={18} />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">Thông tin đầy đủ đang hiển thị tạm thời</h2>
                <p className="mt-1 text-xs text-[var(--admin-muted)]">Tự ẩn sau {remainingSeconds} giây.</p>
              </div>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Họ tên đầy đủ" value={revealed.fullName} />
              <Detail label="Số CCCD đầy đủ" value={revealed.idNumber} />
              <Detail label="Ngày sinh đầy đủ" value={revealed.dateOfBirth} />
            </dl>
            <Button variant="outline" onClick={() => hide("hidden")}><EyeOff aria-hidden="true" size={16} />Ẩn thông tin</Button>
          </section>
        )}

        {decisionStage === "idle" && (view === "masked" || view === "hidden" || view === "expired") && item.status === "pending_review" && (
          <section className="space-y-3">
            {view !== "masked" && <p role="status" className="text-sm text-[var(--admin-muted)]">{view === "expired" ? "Thông tin đầy đủ đã tự ẩn." : "Thông tin đầy đủ đã được ẩn."}</p>}
            <p className="text-sm text-[var(--admin-muted)]">Chỉ xem thông tin cá nhân khi cần thiết cho công việc. Thao tác này sẽ được ghi nhận.</p>
            <Button type="button" onClick={() => { setFailure(null); setView("reason"); }}>Nhập lý do để tiếp tục</Button>
          </section>
        )}
        {decisionStage === "idle" && (view === "masked" || view === "hidden" || view === "expired") && item.status !== "pending_review" && (
          <section className="space-y-3">
            <p className="text-sm text-[var(--admin-muted)]">Hồ sơ này đã được xử lý. Thông tin cá nhân chỉ được hiển thị ở dạng đã che.</p>
            <Button type="button" variant="outline" onClick={onRefresh}>Làm mới danh sách</Button>
          </section>
        )}

        {decisionStage === "idle" && item.status === "pending_review" && (view === "reason" || view === "pending" || view === "failed") && (
          <form className="space-y-4 border-t border-[var(--admin-border)] pt-4" onSubmit={submitReveal} noValidate aria-busy={view === "pending"}>
            <AdminFormField
              label="Lý do xem thông tin đầy đủ"
              required
              description="Lý do sẽ được ghi nhận cùng thao tác xem. Không nhập thêm dữ liệu cá nhân không cần thiết."
              error={reasonError}
              renderControl={({ id, ...props }) => (
                <Textarea
                  {...register("reason")}
                  {...props}
                  id={id}
                  rows={3}
                  maxLength={300}
                  disabled={view === "pending"}
                />
              )}
            />
            <p className="text-right text-xs text-[var(--admin-muted)]" aria-live="polite">{reason.trim().length}/300 ký tự</p>
            {failure && <div role="alert" className="space-y-1 rounded-md border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-background)] p-3 text-sm text-[var(--admin-danger-foreground)]">
              <p>{failure.message}</p>
              {failure.refreshQueue && <Button type="button" variant="outline" onClick={onRefresh}>Làm mới danh sách</Button>}
            </div>}
            <AdminFormActions>
              <Button type="button" variant="outline" disabled={view === "pending"} onClick={() => hide("masked")}>Hủy</Button>
              <Button type="submit" disabled={view === "pending"} aria-busy={view === "pending"}>
                {view === "pending" ? <><LoaderCircle aria-hidden="true" size={16} className="motion-safe:animate-spin" />Đang gửi yêu cầu…</> : "Xem thông tin đầy đủ"}
              </Button>
            </AdminFormActions>
          </form>
        )}

        {decisionStage === "idle" && item.status === "pending_review" && (
          <section aria-label="Quyết định xử lý hồ sơ" className="space-y-3 border-t border-[var(--admin-border)] pt-4">
            <div>
              <h2 className="text-sm font-semibold">Xử lý hồ sơ</h2>
              <p className="mt-1 text-xs text-[var(--admin-muted)]">Quyết định sẽ được ghi vào lịch sử xử lý.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={view === "pending"} className="bg-[var(--admin-success)] text-white hover:opacity-90" onClick={() => beginDecisionEditing("approve")}>Phê duyệt</Button>
              <Button type="button" variant="destructive" disabled={view === "pending"} onClick={() => beginDecisionEditing("reject")}>Từ chối</Button>
            </div>
          </section>
        )}

        {decisionStage === "editing" && (
          <form className="space-y-4 border-t border-[var(--admin-border)] pt-4" onSubmit={continueToDecisionConfirmation} noValidate>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Chọn quyết định</legend>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" aria-pressed={decisionValue === "approve"} className={decisionValue === "approve" ? "border-[var(--admin-success)] bg-green-50 text-green-800" : ""} onClick={() => { decisionForm.setValue("decision", "approve", { shouldValidate: true }); decisionForm.clearErrors("decision"); }}>Phê duyệt</Button>
                <Button type="button" variant="outline" aria-pressed={decisionValue === "reject"} className={decisionValue === "reject" ? "border-[var(--admin-danger)] bg-red-50 text-red-800" : ""} onClick={() => { decisionForm.setValue("decision", "reject", { shouldValidate: true }); decisionForm.clearErrors("decision"); }}>Từ chối</Button>
              </div>
              {decisionForm.formState.errors.decision?.message && <p role="alert" className="text-xs text-[var(--admin-danger-foreground)]">{decisionForm.formState.errors.decision.message}</p>}
            </fieldset>
            <AdminFormField
              label="Lý do"
              required={decisionValue === "reject"}
              description={decisionValue === "reject" ? "Bắt buộc từ 5 đến 300 ký tự sau khi bỏ khoảng trắng." : "Không bắt buộc khi phê duyệt; nếu nhập, dùng từ 5 đến 300 ký tự."}
              error={decisionForm.formState.errors.reason?.message}
              renderControl={({ id, required, ...props }) => (
                <Textarea
                  {...decisionForm.register("reason")}
                  {...props}
                  id={id}
                  required={required}
                  rows={3}
                  disabled={view === "pending"}
                  aria-label="Lý do xử lý hồ sơ"
                />
              )}
            />
            <p className="text-right text-xs text-[var(--admin-muted)]">{decisionReason.trim().length}/300 ký tự</p>
            <p className="text-sm text-[var(--admin-muted)]">Thông tin danh tính đầy đủ không được đưa vào yêu cầu quyết định.</p>
            {decisionFailure && <p role="alert" className="rounded-md border border-[var(--admin-danger)]/30 bg-[var(--admin-danger-background)] p-3 text-sm text-[var(--admin-danger-foreground)]">{decisionFailure}</p>}
            <AdminFormActions>
              <Button type="button" variant="outline" onClick={() => { decisionForm.reset({ decision: null, reason: "" }); setDecisionFailure(null); setDecisionStage("idle"); }}>Hủy</Button>
              <Button type="submit">Tiếp tục</Button>
            </AdminFormActions>
          </form>
        )}

        {decisionStage === "confirming" && (
          <section aria-label="Xác nhận quyết định" className="space-y-4 border-t border-[var(--admin-border)] pt-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold">{decisionValue === "approve" ? "Xác nhận phê duyệt" : "Xác nhận từ chối"}</h2>
              <p className="text-sm text-[var(--admin-muted)]">Kiểm tra thông tin đã che trước khi xác nhận. Thao tác sẽ được ghi vào lịch sử xử lý.</p>
            </div>
            <dl className="grid gap-3 rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] p-3 sm:grid-cols-2">
              <Detail label="Tài khoản" value={item.accountFullNameMasked} />
              <Detail label="Số CCCD đã che" value={item.maskedIdNumber} />
              <Detail label="Quyết định" value={decisionValue === "approve" ? "Phê duyệt" : "Từ chối"} />
              {decisionReason.trim() && <Detail label="Lý do" value={decisionReason.trim()} />}
            </dl>
            {decisionFailure && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">{decisionFailure}</p>}
            <AdminFormActions>
              <Button type="button" variant="outline" onClick={() => setDecisionStage("editing")}>Hủy</Button>
              <Button type="button" disabled={!currentPageFreshForDecision()} variant={decisionValue === "reject" ? "destructive" : "primary"} className={decisionValue === "approve" ? "bg-[var(--admin-success)] text-white hover:opacity-90" : ""} onClick={() => void confirmDecision()}>
                {decisionValue === "approve" ? "Xác nhận phê duyệt" : "Xác nhận từ chối"}
              </Button>
            </AdminFormActions>
          </section>
        )}

        {decisionStage === "submitting" && (
          <div role="status" aria-live="polite" className="flex items-center gap-2 border-t border-[var(--admin-border)] pt-4 text-sm">
            <LoaderCircle aria-hidden="true" size={16} className="motion-safe:animate-spin" />
            Đang gửi quyết định…
          </div>
        )}

        {decisionStage === "uncertain" && (
          <section aria-label="Chưa xác định được kết quả" className="space-y-3 border-t border-[var(--admin-border)] pt-4">
            <p role="alert" className="rounded-md border border-amber-500/30 bg-amber-50 p-3 text-sm text-amber-950">{decisionFailure}</p>
            <p className="text-xs text-[var(--admin-muted)]">Thử lại sẽ gửi đúng quyết định đã xác nhận với cùng khóa yêu cầu. Không sửa nội dung trong lúc cần đối chiếu. Đóng hộp thoại không hủy được lệnh phía máy chủ; danh sách sẽ được tải lại trước lần quyết định tiếp theo.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={!currentPageFreshForDecision()} variant={decisionValue === "reject" ? "destructive" : "primary"} className={decisionValue === "approve" ? "bg-[var(--admin-success)] text-white hover:opacity-90" : ""} onClick={() => void retryUncertainDecision()}>Thử lại cùng quyết định</Button>
              <Button type="button" variant="outline" onClick={onRefresh}>Làm mới danh sách để đối chiếu</Button>
            </div>
          </section>
        )}

        {decisionStage === "conflict" && (
          <section aria-label="Cần đối chiếu trạng thái hồ sơ" className="space-y-3 border-t border-[var(--admin-border)] pt-4">
            <p role="alert" className="rounded-md border border-amber-500/30 bg-amber-50 p-3 text-sm text-amber-950">{decisionFailure}</p>
            <Button type="button" variant="outline" onClick={onRefresh}>Làm mới danh sách</Button>
          </section>
        )}
      </div>
    </AdminDialog>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 border-b border-[var(--admin-border)] pb-3"><dt className="text-xs font-medium text-[var(--admin-muted)]">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>;
}
