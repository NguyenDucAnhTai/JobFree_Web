import { useRef, useState, type FormEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { AdminApiError } from "@/api/admin/adminApiClient.ts";
import { AdminDialog, AdminFormField, formatAdminDateTime } from "@/components/admin";
import { Textarea } from "@/components/ui/admin-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { transitionUserUseCase } from "../usecases";
import { transitionFormSchema, type TransitionFormInput, type TransitionFormValues } from "../schemas/user-status.schema";
import { userStateLabels, transitionActionLabels } from "../models/user-management.model";
import type { UserDetail, UserTransition } from "@/services/admin/user.service";

type TransitionPhase = "editing" | "confirming" | "submitting" | "uncertain";
export function UserStatusDialog({ user, open, onOpenChange, onStatusChanged }: {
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
      await transitionUserUseCase(user.id, { expectedVersion: user.version, ...body }, idempotencyKey.current);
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
      <p className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] p-3 text-sm">Đang thao tác với <strong>{user.identity.displayName}</strong>. Tài khoản hiện ở trạng thái {userStateLabels[user.state].toLocaleLowerCase("vi-VN")}.</p>
      <AdminFormField label="Thao tác" required error={errors.action?.message} description="Backend sẽ kiểm tra thao tác có phù hợp trạng thái hiện tại hay không." renderControl={({ id, ...props }) => <select id={id} {...props} {...register("action")} className="h-10 rounded-[var(--admin-radius-control)] border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)]">{(Object.keys(transitionActionLabels) as UserTransition["action"][]).map((value) => <option key={value} value={value}>{transitionActionLabels[value]}</option>)}</select>} />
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
      {phase === "confirming" && <><Button variant="outline" onClick={() => setPhase("editing")}>Quay lại</Button><Button variant="destructive" onClick={() => { if (intent) void submitTransition(intent); }} disabled={!intent}>Xác nhận {intent ? transitionActionLabels[intent.action].toLocaleLowerCase("vi-VN") : ""}</Button></>}
      {phase === "submitting" && <Button disabled aria-busy="true">Đang gửi…</Button>}
      {phase === "uncertain" && <><Button variant="outline" onClick={() => onOpenChange(false)}>Đóng</Button><Button onClick={() => { if (intent) void submitTransition(intent, true); }}>Gửi lại đúng yêu cầu</Button></>}
    </div>}
  >
    {phase === "editing" ? formFields : <div className="space-y-4">
      <p className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] p-3 text-sm">Tài khoản <strong>{user.identity.displayName}</strong> · {intent ? transitionActionLabels[intent.action] : ""}.</p>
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

function DetailField({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-xs font-medium text-[var(--admin-muted)]">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>;
}
