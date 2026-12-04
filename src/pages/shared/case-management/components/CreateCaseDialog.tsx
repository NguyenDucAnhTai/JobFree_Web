import { AdminDialog } from "@/components/admin";
import { Select, Textarea } from "@/components/ui/admin-controls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { caseSeverities, caseSeverityLabels, caseTypes, caseTypeLabels } from "../models/case-management.model";

export type CreateCaseForm = { type: string; severity: string; subject: string; description: string };
export function CreateCaseDialog({ open, onOpenChange, form, onForm, error, busy, intentStatus, onSubmit }: { open: boolean; onOpenChange: (value: boolean) => void; form: CreateCaseForm; onForm: (value: CreateCaseForm) => void; error: string; busy: boolean; intentStatus?: "pending" | "uncertain" | "conflict"; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void }) {
  const locked = busy || intentStatus === "pending" || intentStatus === "uncertain" || intentStatus === "conflict";
  const change = (key: keyof CreateCaseForm, value: string) => onForm({ ...form, [key]: value });
  return <AdminDialog open={open} onOpenChange={onOpenChange} dismissible={!busy} title="Tạo hồ sơ vụ việc" description="Hồ sơ thủ công sẽ tạo ở trạng thái Mở, chưa liên kết ca làm hoặc bằng chứng.">
    <form className="space-y-4" onSubmit={onSubmit}>
      <label className="grid gap-1.5 text-sm font-medium">Loại hồ sơ<Select disabled={locked} value={form.type} onValueChange={(value) => change("type", value)} options={caseTypes.map((value) => ({ value, label: caseTypeLabels[value] }))} /></label>
      <label className="grid gap-1.5 text-sm font-medium">Mức độ<Select disabled={locked} value={form.severity} onValueChange={(value) => change("severity", value)} options={caseSeverities.map((value) => ({ value, label: caseSeverityLabels[value] }))} /></label>
      <label className="grid gap-1.5 text-sm font-medium">Tiêu đề<Input disabled={locked} required minLength={5} maxLength={200} value={form.subject} onChange={(event) => change("subject", event.target.value)} /></label>
      <label className="grid gap-1.5 text-sm font-medium">Mô tả<Textarea disabled={locked} required minLength={10} maxLength={5000} value={form.description} onChange={(event) => change("description", event.target.value)} /></label>
      {intentStatus === "uncertain" && <p className="text-sm text-[var(--admin-warning)]">Chưa xác minh được kết quả tạo hồ sơ. Có thể đóng hộp thoại nhưng không tải lại trang. Mở lại và gửi đúng yêu cầu này để đối chiếu cùng mã gửi; nếu vẫn không rõ, hãy dừng và nhờ quản trị viên kiểm tra.</p>}
      {intentStatus === "pending" && !busy && <p role="status" className="text-sm text-[var(--admin-warning)]">Yêu cầu trước đó vẫn đang được gửi. Hãy đợi đến khi có kết quả trước khi tiếp tục.</p>}
      {intentStatus === "conflict" && <p className="text-sm text-[var(--admin-danger-foreground)]">Yêu cầu đang có xung đột mã lệnh. Không thể gửi lại hoặc tạo mã lệnh khác; hãy nhờ quản trị viên đối soát.</p>}
      {error && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">{error}</p>}
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Đóng</Button><Button type="submit" disabled={busy || intentStatus === "pending" || intentStatus === "conflict"} aria-busy={busy || intentStatus === "pending"}>{busy || intentStatus === "pending" ? "Đang tạo…" : intentStatus === "uncertain" ? "Gửi lại cùng yêu cầu" : "Tạo hồ sơ"}</Button></div>
    </form>
  </AdminDialog>;
}
