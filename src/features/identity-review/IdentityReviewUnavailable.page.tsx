import { AdminAsyncState, AdminPage, AdminPageContent, AdminPageHeader } from "../../components/admin";

export default function IdentityReviewUnavailablePage() {
  return (
    <AdminPage>
      <AdminPageContent>
        <AdminPageHeader title="Xác minh danh tính" description="Khu vực dành cho nhân sự được cấp quyền xác minh." />
        <AdminAsyncState kind="unsupported" description="Danh sách hồ sơ xác minh chưa được triển khai." />
      </AdminPageContent>
    </AdminPage>
  );
}
