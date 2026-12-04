import { BarChart3, Database, FileChartColumn } from "lucide-react";
import { AdminPageContent, AdminPageHeader, AdminSection, AdminSectionHeader } from "../../components/admin";
import { Badge } from "../../components/ui";

const dataAreas = [
  { title: "Phân tích vận hành", description: "Tổng quan ca làm và hoạt động trên nền tảng.", icon: BarChart3 },
  { title: "Chất lượng dữ liệu", description: "Theo dõi tính đầy đủ và độ mới của dữ liệu.", icon: Database },
  { title: "Báo cáo", description: "Tạo và xem các báo cáo được cấp quyền.", icon: FileChartColumn },
];

export default function AdminDataDashboardPage() {
  return (
    <AdminPageContent>
      <AdminPageHeader title="Tổng quan dữ liệu" description="Phân tích, chất lượng dữ liệu và báo cáo JobFree." />

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:p-5" aria-label="Trạng thái dữ liệu">
        <div><h2 className="text-sm font-semibold">Nguồn phân tích</h2><p className="mt-1 text-sm text-[var(--admin-muted)]">Chưa có nguồn dữ liệu phân tích sẵn sàng.</p></div>
        <Badge variant="warning">Chưa khả dụng</Badge>
      </section>

      <AdminSection>
        <AdminSectionHeader title="Không gian phân tích" description="Các công cụ dành cho đội ngũ quản trị dữ liệu." />
        <div className="grid gap-4 md:grid-cols-3">
          {dataAreas.map(({ title, description, icon: Icon }) => (
            <article key={title} className="min-h-36 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 transition-colors hover:border-[#d4a900] motion-reduce:transition-none sm:p-5">
              <span aria-hidden="true" className="mb-4 grid size-9 place-items-center rounded-md bg-[var(--admin-primary-soft)] text-[#713f12]"><Icon size={18} /></span>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-5 text-[var(--admin-muted)]">{description}</p>
            </article>
          ))}
        </div>
      </AdminSection>

      <p role="status" className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 py-3 text-sm text-[var(--admin-muted)]">Chỉ số và báo cáo sẽ hiển thị khi nguồn dữ liệu được xác nhận.</p>
    </AdminPageContent>
  );
}
