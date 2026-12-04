import { Activity, KeyRound, Settings2, UsersRound } from "lucide-react";
import { AdminPageContent, AdminPageHeader, AdminSection, AdminSectionHeader } from "../../components/admin";
import { useAuthStore } from "../../stores";
import { Badge } from "../../components/ui";

const systemAreas = [
  { title: "Tài khoản quản trị", description: "Theo dõi tài khoản và trạng thái truy cập.", icon: UsersRound },
  { title: "Vai trò và quyền", description: "Xem cấu hình quyền truy cập của hệ thống.", icon: KeyRound },
  { title: "Nhật ký hoạt động", description: "Theo dõi các sự kiện quản trị đã ghi nhận.", icon: Activity },
  { title: "Cấu hình hệ thống", description: "Quản lý các thiết lập chung khi được hỗ trợ.", icon: Settings2 },
];

export default function AdminSystemDashboardPage() {
  const user = useAuthStore((state) => state.user);

  return (
    <AdminPageContent>
      <AdminPageHeader title="Quản trị hệ thống" description="Tài khoản, quyền truy cập và cấu hình JobFree." />

      <section className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:p-5" aria-label="Tài khoản hiện tại">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--admin-primary-soft)] text-[#713f12] font-semibold">{user?.name.trim().slice(0, 1).toLocaleUpperCase("vi-VN") || "A"}</span>
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{user?.name || "Tài khoản Admin"}</p><p className="mt-0.5 text-xs text-[var(--admin-muted)]">Quản trị hệ thống</p></div>
      </section>

      <AdminSection>
        <AdminSectionHeader title="Công cụ quản trị" description="Các khu vực hiện có trong không gian hệ thống." actions={<Badge variant="warning">Chưa khả dụng</Badge>} />
        <div className="overflow-hidden rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] divide-y divide-[var(--admin-border)]">
          {systemAreas.map(({ title, description, icon: Icon }) => (
            <article key={title} className="flex min-h-20 items-center gap-4 px-4 py-4 sm:px-5">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md bg-[var(--admin-secondary)] text-[var(--admin-muted)]"><Icon size={18} /></span>
              <div className="min-w-0"><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-sm text-[var(--admin-muted)]">{description}</p></div>
            </article>
          ))}
        </div>
      </AdminSection>

      <p role="status" className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 text-sm text-[var(--admin-muted)]">Chưa có thao tác quản trị nào được bật trên trang này.</p>
    </AdminPageContent>
  );
}
