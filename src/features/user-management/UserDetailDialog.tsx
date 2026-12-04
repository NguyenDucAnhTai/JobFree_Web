import { useEffect, useRef, useState, type FormEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import { AdminAsyncState, AdminFormField, formatAdminDateTime } from "../../components/admin";
import { AdminDialog } from "../../components/admin/AdminDialog";
import { Badge, Textarea } from "../../components/ui/admin-controls";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { userManagementApi } from "./user-management.api";
import type { UserDetail, UserTransition } from "./user-management.api";

const stateLabels: Record<UserDetail["state"], string> = {
  ACTIVE: "Đang hoạt động",
  SUSPENDED: "Tạm khóa",
  BLOCKED: "Đã chặn",
};
const verificationLabels: Record<UserDetail["verificationState"], string> = {
  PENDING: "Chờ xác minh",
  IN_REVIEW: "Đang xem xét",
  NEEDS_INFORMATION: "Cần bổ sung thông tin",
  VERIFIED: "Đã xác minh",
  REJECTED: "Không đạt xác minh",
};
const transitionLabels: Record<UserTransition["action"], string> = {
  SUSPEND: "Tạm khóa",
  BLOCK: "Chặn tài khoản",
  REACTIVATE: "Mở lại tài khoản",
};
const transitionFormSchema = z.object({
  action: z.enum(["SUSPEND", "BLOCK", "REACTIVATE"]),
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
type TransitionFormInput = z.input<typeof transitionFormSchema>;
type TransitionFormValues = z.output<typeof transitionFormSchema>;
type TransitionPhase = "editing" | "confirming" | "submitting" | "uncertain";

export function UserDetailDialog({
  userId,
  open,
  authorizationScope,
  canManageStatus,
  reloadKey,
  onOpenChange,
  onStatusChanged,
}: {
  userId: string | null;
  open: boolean;
  authorizationScope: string;
  canManageStatus: boolean;
  reloadKey: number;
  onOpenChange: (open: boolean) => void;
  onStatusChanged: () => void;
}) {
  const [result, setResult] = useState<{ key: string; user: UserDetail } | null>(null);
  const [error, setError] = useState<{ key: string; error: AdminApiError } | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const requestKey = `${authorizationScope}:${userId ?? ""}:${reloadKey}:${retryKey}`;
  const currentUser = result?.key === requestKey ? result.user : null;
  const currentError = error?.key === requestKey ? error.error : null;
  const state = useAuthStore((value) => value.status);
  const principal = useAuthStore((value) => value.user);
  const hasCapability = useAuthStore((value) => value.hasCapability);
  const authorized = Boolean(userId && open && authorizationScope && isCurrentAuthorization(state, principal) && hasCapability("identity.masked.read"));

  useEffect(() => {
    if (!authorized || !userId) return;
    const controller = new AbortController();
    const key = requestKey;
    void userManagementApi.detail(userId, controller.signal).then((user) => {
      if (!controller.signal.aborted) setResult({ key, user });
    }).catch((reason: unknown) => {
      if (controller.signal.aborted || (reason instanceof AdminApiError && reason.kind === "cancelled")) return;
      setError({ key, error: reason instanceof AdminApiError ? reason : new AdminApiError("Không thể tải hồ sơ người dùng.", "network") });
    });
    return () => controller.abort();
  }, [authorized, userId, requestKey]);

  return <>
    <AdminDialog
      open={open && Boolean(userId)}
      onOpenChange={onOpenChange}
      title="Chi tiết người dùng"
      description="Thông tin liên hệ được che. Màn hình này không tải thông tin định danh đầy đủ."
      footer={currentUser && canManageStatus ? <UserStatusLauncher user={currentUser} onStatusChanged={onStatusChanged} /> : undefined}
    >
      {!authorized && <AdminAsyncState kind="forbidden" />}
      {authorized && !currentUser && !currentError && <AdminAsyncState kind="loading" />}
      {authorized && currentError && <AdminAsyncState kind="error" error={currentError} onRetry={() => { setError(null); setRetryKey((value) => value + 1); }} />}
      {currentUser && <UserDetailContent user={currentUser} />}
    </AdminDialog>
  </>;
}

function UserDetailContent({ user }: { user: UserDetail }) {
  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2">
        <DetailField label="Tên người dùng" value={user.identity.displayName} />
        <DetailField label="Vai trò" value={user.identity.role === "WORKER" ? "Người lao động" : "Nhà tuyển dụng"} />
        <DetailField label="Email" value={user.identity.emailMasked ?? "Chưa có thông tin"} />
        <DetailField label="Số điện thoại" value={user.identity.phoneMasked ?? "Chưa có thông tin"} />
        <DetailField label="Khu vực" value={user.region.label} />
        <DetailField label="Ngày đăng ký" value={formatAdminDateTime(user.registeredAt)} />
      </section>
      <section className="space-y-3 border-t border-[var(--admin-border)] pt-4">
        <h3 className="font-semibold">Trạng thái và hoạt động</h3>
        <div className="flex flex-wrap gap-2"><Badge variant={user.state === "ACTIVE" ? "success" : user.state === "SUSPENDED" ? "warning" : "danger"}>{stateLabels[user.state]}</Badge><Badge variant={user.verificationState === "VERIFIED" ? "success" : user.verificationState === "REJECTED" ? "danger" : "warning"}>{verificationLabels[user.verificationState]}</Badge></div>
        <dl className="grid gap-3 sm:grid-cols-3">
          <DetailField label="Số ca" value={user.jobCount.toLocaleString("vi-VN")} />
          <DetailField label="Đánh giá" value={user.rating === null ? "Chưa có" : user.rating.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} />
          <DetailField label="Tỷ lệ hoàn thành" value={user.completionRate === null ? "Chưa có" : new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 1 }).format(user.completionRate)} />
          <DetailField label="Lần vắng mặt" value={user.noShowCount.toLocaleString("vi-VN")} />
          <DetailField label="Tranh chấp" value={user.disputeCount.toLocaleString("vi-VN")} />
          <DetailField label="Vụ việc đang mở" value={user.activeCases.length.toLocaleString("vi-VN")} />
        </dl>
        <div className="rounded-md bg-[var(--admin-secondary)] p-3"><p className="text-xs font-semibold text-[var(--admin-muted)]">Tóm tắt đánh giá</p><p className="mt-1 text-sm">{user.reviewSummary}</p></div>
      </section>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-xs font-medium text-[var(--admin-muted)]">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>;
}

function UserStatusLauncher({ user, onStatusChanged }: { user: UserDetail; onStatusChanged: () => void }) {
  const [open, setOpen] = useState(false);
  return <>
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="max-w-lg text-xs leading-5 text-[var(--admin-muted)]">Thay đổi trạng thái cần lý do và một vụ việc đang mở có liên quan.</p>
      <Button variant="outline" onClick={() => setOpen(true)}>Thay đổi trạng thái</Button>
    </div>
    <UserStatusDialog user={user} open={open} onOpenChange={setOpen} onStatusChanged={onStatusChanged} />
  </>;
}

function UserStatusDialog({ user, open, onOpenChange, onStatusChanged }: {
  user: UserDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChanged: () => void;
}) {
  const [phase, setPhase] = useState<TransitionPhase>("editing");
  const [intent, setIntent] = useState<TransitionFormValues | null>(null);
  const [failure, setFailure] = useState<{ message: string; uncertain: boolean; traceId?: string } | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const { register, handleSubmit, control, formState: { errors } } = useForm<TransitionFormInput, unknown, TransitionFormValues>({
    resolver: zodResolver(transitionFormSchema),
    mode: "onSubmit",
    defaultValues: { action: user.state === "ACTIVE" ? "SUSPEND" : "REACTIVATE", caseId: "", reason: "", expiresAt: "" },
  });
  const action = useWatch({ control, name: "action" });

  function review(values: TransitionFormValues) {
    setIntent(values);
    setFailure(null);
    setPhase("confirming");
  }

  async function submitTransition(values: TransitionFormValues, retry = false) {
    if (!intent && !retry) return;
    const body = retry ? intent : values;
    if (!body) return;
    if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID();
    setFailure(null);
    setPhase("submitting");
    try {
      await userManagementApi.transition(user.id, { expectedVersion: user.version, ...body }, idempotencyKey.current);
      setPhase("editing");
      setIntent(null);
      idempotencyKey.current = null;
      onOpenChange(false);
      onStatusChanged();
    } catch (reason: unknown) {
      const apiError = reason instanceof AdminApiError ? reason : null;
      const uncertain = !apiError || ["network", "timeout", "server", "dependency-unavailable"].includes(apiError.kind);
      setFailure({ message: errorMessage(apiError), uncertain, traceId: apiError?.traceId });
      setPhase(uncertain ? "uncertain" : "editing");
      if (!uncertain) idempotencyKey.current = null;
    }
  }

  function onFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void handleSubmit(review)(event);
  }

  const dismissible = phase !== "submitting";
  const formFields = (
    <form id="user-status-form" className="space-y-4" onSubmit={onFormSubmit}>
      <p className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] p-3 text-sm">Đang thao tác với <strong>{user.identity.displayName}</strong>. Tài khoản hiện ở trạng thái {stateLabels[user.state].toLocaleLowerCase("vi-VN")}.</p>
      <AdminFormField label="Thao tác" required error={errors.action?.message} description="Backend sẽ kiểm tra thao tác có phù hợp trạng thái hiện tại hay không." renderControl={({ id, ...props }) => <select id={id} {...props} {...register("action")} className="h-10 rounded-[var(--admin-radius-control)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)]">{(Object.keys(transitionLabels) as UserTransition["action"][]).map((value) => <option key={value} value={value}>{transitionLabels[value]}</option>)}</select>} />
      <AdminFormField label="Vụ việc đang mở có liên quan" required error={errors.caseId?.message} description="Backend sẽ kiểm tra vụ việc liên quan trực tiếp đến người dùng và còn đang mở." renderControl={({ id, ...props }) => <select id={id} {...props} {...register("caseId")} className="h-10 rounded-[var(--admin-radius-control)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)]"><option value="">Chọn vụ việc</option>{user.activeCases.map((caseId) => <option key={caseId} value={caseId}>{caseId}</option>)}</select>} />
      {user.activeCases.length === 0 && <p className="text-sm text-[var(--admin-warning)]">Chưa có vụ việc đang mở liên quan; hiện chưa thể gửi thay đổi trạng thái.</p>}
      <AdminFormField label="Lý do" required error={errors.reason?.message} description="Từ 10 đến 1000 ký tự; nội dung được ghi vào nhật ký xử lý." renderControl={({ id, ...props }) => <Textarea id={id} {...props} {...register("reason")} rows={4} maxLength={1000} />} />
      {action === "SUSPEND" && <AdminFormField label="Tự động mở lại vào thời điểm" error={errors.expiresAt?.message} description="Không bắt buộc. Nếu chọn, thời điểm phải ở tương lai." renderControl={({ id, ...props }) => <Input id={id} {...props} type="datetime-local" {...register("expiresAt")} />} />}
      {failure && <div role="alert" className="space-y-1 rounded-md border border-[var(--admin-danger-foreground)]/25 bg-[var(--admin-danger)] p-3 text-sm text-[var(--admin-danger-foreground)]"><p>{failure.message}</p>{failure.traceId && <p className="text-xs">Mã tra cứu: <code>{failure.traceId}</code></p>}</div>}
    </form>
  );

  return <AdminDialog
    open={open}
    onOpenChange={(next) => { if (dismissible) onOpenChange(next); }}
    title={phase === "confirming" || phase === "uncertain" ? "Xác nhận thay đổi trạng thái" : "Thay đổi trạng thái tài khoản"}
    description="Thao tác có hiệu lực theo quy tắc hệ thống và được ghi nhận để kiểm tra."
    dismissible={dismissible}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      {phase === "editing" && <><Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button><Button type="submit" form="user-status-form" disabled={user.activeCases.length === 0}>Tiếp tục</Button></>}
      {phase === "confirming" && <><Button variant="outline" onClick={() => setPhase("editing")}>Quay lại</Button><Button variant="destructive" onClick={() => { if (intent) void submitTransition(intent); }} disabled={!intent}>Xác nhận {intent ? transitionLabels[intent.action].toLocaleLowerCase("vi-VN") : ""}</Button></>}
      {phase === "submitting" && <Button disabled aria-busy="true">Đang gửi…</Button>}
      {phase === "uncertain" && <><Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button><Button onClick={() => { if (intent) void submitTransition(intent, true); }}>Gửi lại đúng yêu cầu</Button></>}
    </div>}
  >
    {phase === "editing" ? formFields : <div className="space-y-4">
      <p className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] p-3 text-sm">Tài khoản <strong>{user.identity.displayName}</strong> · {intent ? transitionLabels[intent.action] : ""}.</p>
      {intent && <dl className="grid gap-3 text-sm"><DetailField label="Vụ việc liên quan" value={intent.caseId} /><DetailField label="Lý do" value={intent.reason} />{intent.expiresAt && <DetailField label="Tự mở lại" value={formatAdminDateTime(intent.expiresAt)} />}</dl>}
      {intent?.action === "BLOCK" && <p className="text-sm text-[var(--admin-muted)]">Chặn tài khoản không xóa khoản phải trả; thao tác chỉ ảnh hưởng việc ghép ca trong tương lai và không thay đổi ca đã chốt.</p>}
      {failure && <p role="alert" className="rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-3 text-sm text-[var(--admin-warning)]">{failure.message}{failure.traceId ? ` · Mã tra cứu: ${failure.traceId}` : ""}</p>}
    </div>}
  </AdminDialog>;
}

function errorMessage(error: AdminApiError | null) {
  if (!error) return "Chưa xác nhận được kết quả. Có thể gửi lại đúng yêu cầu để tránh tạo thao tác mới.";
  if (error.kind === "dependency-unavailable") return "Dịch vụ xử lý trạng thái đang tạm thời không khả dụng. Kết quả chưa được xác nhận.";
  if (error.kind === "conflict") return "Thông tin người dùng đã thay đổi. Hãy tải lại hồ sơ trước khi thao tác tiếp.";
  if (error.kind === "forbidden") return "Tài khoản hiện tại không có quyền thực hiện thao tác này.";
  if (error.kind === "not-found") return "Không tìm thấy người dùng hoặc vụ việc trong phạm vi được phép.";
  if (error.kind === "validation") return "Thông tin chưa đáp ứng quy tắc xử lý. Kiểm tra lại lý do, vụ việc và thời hạn.";
  return "Chưa xác nhận được kết quả. Có thể gửi lại đúng yêu cầu để tránh tạo thao tác mới.";
}
