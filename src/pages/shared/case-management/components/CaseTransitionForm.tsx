import { Select, Textarea } from "@/components/ui/admin-controls";
import { Button } from "@/components/ui/button";
import type { CaseItem } from "@/api/admin/contracts/case-management.schema";
import { caseTransitions, isCaseTransitionAllowed } from "../models/case-management.model";

export function CaseTransitionForm({ item, action, reason, onAction, onReason, busy, error, notice, intentStatus, onSubmit }: { item: CaseItem; action: string; reason: string; onAction: (value: string) => void; onReason: (value: string) => void; busy: boolean; error: string; notice: string; intentStatus?: "pending" | "uncertain" | "conflict"; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void }) {
  const allowed = caseTransitions.filter((candidate) => isCaseTransitionAllowed(item, candidate.value));
  const locked = busy || intentStatus === "pending" || intentStatus === "uncertain" || intentStatus === "conflict";
  const saved = locked ? caseTransitions.find((candidate) => candidate.value === action) : undefined;
  const options = saved && !allowed.some((candidate) => candidate.value === saved.value) ? [...allowed, saved] : allowed;
  return <section className="space-y-3 border-t border-[var(--admin-border)] pt-4">
    <h2 className="font-semibold">Cập nhật trạng thái</h2>
    {options.length ? <form onSubmit={onSubmit} className="space-y-3">
      <label className="grid gap-1.5 text-sm font-medium">Thao tác<Select disabled={locked} value={action} onValueChange={onAction} options={[{ value: "", label: "Chọn thao tác", disabled: true }, ...options.map(({ value, label }) => ({ value, label }))]} /></label>
      <label className="grid gap-1.5 text-sm font-medium">Lý do (tối thiểu 10 ký tự)<Textarea disabled={locked} required minLength={10} maxLength={1000} value={reason} onChange={(event) => onReason(event.target.value)} /></label>
      {intentStatus === "uncertain" && <p className="text-sm text-[var(--admin-warning)]">Chưa xác minh được kết quả. Không tải lại trang; chỉ gửi lại cùng thao tác với cùng mã gửi. Nếu vẫn không rõ, hãy dừng và nhờ quản trị viên kiểm tra.</p>}
      {intentStatus === "pending" && !busy && <p role="status" className="text-sm text-[var(--admin-warning)]">Thao tác trước đó vẫn đang được gửi. Hãy đợi kết quả trước khi tiếp tục.</p>}
      {intentStatus === "conflict" && <p className="text-sm text-[var(--admin-danger-foreground)]">Không thể đối chiếu mã lệnh. Không gửi lại bằng mã mới; hãy nhờ quản trị viên kiểm tra hồ sơ.</p>}
      {notice && <p role="status" className="text-sm text-[var(--admin-warning)]">{notice}</p>}
      {error && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">{error}</p>}
      <Button disabled={!action || reason.trim().length < 10 || busy || intentStatus === "pending" || intentStatus === "conflict"} aria-busy={busy || intentStatus === "pending"}>{busy || intentStatus === "pending" ? "Đang gửi…" : intentStatus === "uncertain" ? "Gửi lại cùng thao tác" : "Xác nhận cập nhật"}</Button>
    </form> : <p className="text-sm text-[var(--admin-muted)]">Không có thao tác phù hợp với trạng thái hiện tại.</p>}
  </section>;
}
