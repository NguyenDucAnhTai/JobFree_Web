import { useEffect, useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient.ts";
import { AdminAsyncState, formatAdminDateTime } from "@/components/admin";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { Badge } from "@/components/ui/admin-controls";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { getUserDetailUseCase } from "../usecases";
import type { UserDetail } from "@/services/admin/user.service";
import { UserStatusDialog } from "./UserStatusDialog";
import { userStateLabels, userStateVariants, verificationStateLabels } from "../models/user-management.model";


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
    void getUserDetailUseCase(userId, controller.signal).then((user) => {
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
        <div className="flex flex-wrap gap-2"><Badge variant={userStateVariants[user.state]}>{userStateLabels[user.state]}</Badge><Badge variant={user.verificationState === "VERIFIED" ? "success" : user.verificationState === "REJECTED" ? "danger" : "warning"}>{verificationStateLabels[user.verificationState]}</Badge></div>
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

