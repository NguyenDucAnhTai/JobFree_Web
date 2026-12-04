import { useEffect, useMemo, useState } from "react";
import { RotateCw } from "lucide-react";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import {
  AdminAsyncState,
  AdminDataTable,
  AdminPage,
  AdminPageContent,
  AdminPageHeader,
  AdminPagination,
  AdminSearchInput,
  AdminSelectFilter,
  AdminTableSkeleton,
  AdminTableToolbar,
} from "../../components/admin";
import type { AdminSorting, AdminTableColumn } from "../../components/admin";
import { Badge } from "../../components/ui/admin-controls";
import { Button } from "../../components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { UserDetailDialog } from "./UserDetailDialog";
import { userManagementApi } from "./user-management.api";
import type { UserItem, UserManagementQuery } from "./user-management.api";

const roleOptions = [
  { value: "all", label: "Tất cả vai trò" },
  { value: "WORKER", label: "Người lao động" },
  { value: "EMPLOYER", label: "Nhà tuyển dụng" },
];
const stateOptions = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "ACTIVE", label: "Đang hoạt động" },
  { value: "SUSPENDED", label: "Tạm khóa" },
  { value: "BLOCKED", label: "Đã chặn" },
];
const verificationOptions = [
  { value: "all", label: "Mọi trạng thái xác minh" },
  { value: "PENDING", label: "Chờ xác minh" },
  { value: "IN_REVIEW", label: "Đang xem xét" },
  { value: "NEEDS_INFORMATION", label: "Cần bổ sung thông tin" },
  { value: "VERIFIED", label: "Đã xác minh" },
  { value: "REJECTED", label: "Không đạt xác minh" },
];
const stateLabels: Record<UserItem["state"], string> = {
  ACTIVE: "Đang hoạt động",
  SUSPENDED: "Tạm khóa",
  BLOCKED: "Đã chặn",
};
const stateVariants: Record<UserItem["state"], "success" | "warning" | "danger"> = {
  ACTIVE: "success",
  SUSPENDED: "warning",
  BLOCKED: "danger",
};
const verificationLabels: Record<UserItem["verificationState"], string> = {
  PENDING: "Chờ xác minh",
  IN_REVIEW: "Đang xem xét",
  NEEDS_INFORMATION: "Cần bổ sung thông tin",
  VERIFIED: "Đã xác minh",
  REJECTED: "Không đạt xác minh",
};

export default function UserManagementPage() {
  const authStatus = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const authorized = isCurrentAuthorization(authStatus, user) && hasCapability("identity.masked.read");
  const canManageStatus = isCurrentAuthorization(authStatus, user) && hasCapability("support.case.manage");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [sort, setSort] = useState<NonNullable<UserManagementQuery["sort"]>>("-createdAt,id");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [state, setState] = useState("all");
  const [verificationState, setVerificationState] = useState("all");
  const [reload, setReload] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState<{ key: string; data: Awaited<ReturnType<typeof userManagementApi.list>> } | null>(null);
  const [error, setError] = useState<{ key: string; error: AdminApiError } | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detailReload, setDetailReload] = useState(0);

  const query = useMemo<UserManagementQuery>(() => ({
    page,
    pageSize,
    sort,
    ...(search ? { search } : {}),
    ...(role !== "all" ? { role: role as "WORKER" | "EMPLOYER" } : {}),
    ...(state !== "all" ? { state: state as UserItem["state"] } : {}),
    ...(verificationState !== "all" ? { verificationState: verificationState as UserItem["verificationState"] } : {}),
  }), [page, pageSize, sort, search, role, state, verificationState]);
  const queryKey = JSON.stringify(query);
  const currentError = error?.key === queryKey ? error.error : null;
  const currentResult = result?.key === queryKey && !currentError ? result.data : null;
  const loading = authorized && !currentResult && !currentError;

  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    const key = JSON.stringify(query);
    void userManagementApi.list(query, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      setResult({ key, data });
      setError((current) => current?.key === key ? null : current);
      setRefreshing(false);
    }).catch((reason: unknown) => {
      if (controller.signal.aborted || (reason instanceof AdminApiError && reason.kind === "cancelled")) return;
      setError({ key, error: reason instanceof AdminApiError ? reason : new AdminApiError("Không thể tải danh sách người dùng.", "network") });
      setRefreshing(false);
    });
    return () => controller.abort();
  }, [authorized, query, reload]);

  const columns = useMemo<readonly AdminTableColumn<UserItem>[]>(() => [
    { id: "name", header: "Người dùng", cell: (item) => <div className="min-w-44"><p className="font-semibold text-[var(--admin-foreground)]">{item.identity.displayName}</p><p className="text-xs text-[var(--admin-muted)]">{item.identity.emailMasked ?? item.identity.phoneMasked ?? "Chưa có thông tin liên hệ"}</p></div> },
    { id: "role", header: "Vai trò", cell: (item) => item.identity.role === "WORKER" ? "Người lao động" : "Nhà tuyển dụng" },
    { id: "state", header: "Tài khoản", cell: (item) => <Badge variant={stateVariants[item.state]}>{stateLabels[item.state]}</Badge> },
    { id: "verification", header: "Xác minh", cell: (item) => verificationLabels[item.verificationState] },
    { id: "jobs", header: "Số ca", align: "end", cell: (item) => <span className="tabular-nums">{item.jobCount.toLocaleString("vi-VN")}</span> },
    { id: "rating", header: "Đánh giá", align: "end", cell: (item) => item.rating === null ? "Chưa có" : item.rating.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) },
    { id: "createdAt", header: "Ngày đăng ký", sortKey: "createdAt", cell: (item) => <time dateTime={item.registeredAt}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(item.registeredAt))}</time> },
  ], []);

  const sorting: AdminSorting = { key: "createdAt", direction: sort.startsWith("-") ? "desc" : "asc" };
  const resetPage = () => { setPage(1); setRefreshing(false); };
  const applySorting = (next: AdminSorting) => {
    setSort(next.key === "createdAt" ? next.direction === "desc" ? "-createdAt,id" : "createdAt,id" : "-createdAt,id");
    resetPage();
  };
  const refresh = () => {
    setRefreshing(Boolean(currentResult));
    setError(null);
    setReload((value) => value + 1);
  };

  if (!authorized) return <AdminPage><AdminPageContent><AdminAsyncState kind="forbidden" /></AdminPageContent></AdminPage>;

  return (
    <AdminPage>
      <AdminPageContent>
        <AdminPageHeader
          title="Quản lý người dùng"
          description="Tra cứu hồ sơ Worker và Employer với thông tin cá nhân được che theo quyền truy cập."
          actions={<Button variant="outline" onClick={refresh} disabled={loading || refreshing} aria-busy={refreshing}><RotateCw aria-hidden="true" size={16} className={refreshing ? "motion-safe:animate-spin" : undefined} />Tải lại</Button>}
        />

        <form role="search" onSubmit={(event) => { event.preventDefault(); setSearch(searchInput.trim()); resetPage(); }}>
          <AdminTableToolbar label="Tìm và lọc người dùng">
            <AdminSearchInput label="Tìm kiếm" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Tên, email hoặc số điện thoại" maxLength={100} />
            <AdminSelectFilter label="Vai trò" value={role} options={roleOptions} onChange={(value) => { setRole(value); resetPage(); }} />
            <AdminSelectFilter label="Trạng thái tài khoản" value={state} options={stateOptions} onChange={(value) => { setState(value); resetPage(); }} />
            <AdminSelectFilter label="Trạng thái xác minh" value={verificationState} options={verificationOptions} onChange={(value) => { setVerificationState(value); resetPage(); }} />
            <AdminSelectFilter label="Số dòng" value={String(pageSize)} options={[{ value: "20", label: "20 dòng" }, { value: "50", label: "50 dòng" }, { value: "100", label: "100 dòng" }]} onChange={(value) => { setPageSize(Number(value)); resetPage(); }} />
            <div className="flex gap-2"><Button type="submit">Tìm kiếm</Button>{search && <Button type="button" variant="outline" onClick={() => { setSearchInput(""); setSearch(""); resetPage(); }}>Xóa tìm kiếm</Button>}</div>
          </AdminTableToolbar>
        </form>

        <section aria-label="Danh sách người dùng" className="space-y-4">
          {loading && <AdminTableSkeleton columns={7} />}
          {currentError && <AdminAsyncState kind="error" error={currentError} onRetry={refresh} />}
          {currentResult && <>
            <AdminDataTable
              caption="Người dùng JobFree"
              columns={columns}
              rows={currentResult.data}
              getRowId={(item) => item.id}
              sorting={sorting}
              onSortingChange={applySorting}
              isRefreshing={refreshing}
              emptyKind={search || role !== "all" || state !== "all" || verificationState !== "all" ? "no-results" : "empty"}
              renderRowActions={(item) => <Button variant="outline" size="sm" onClick={() => setSelectedUserId(item.id)}>Xem chi tiết</Button>}
            />
            <AdminPagination kind="numbered" page={currentResult.page} onPageChange={setPage} />
          </>}
        </section>
      </AdminPageContent>
      <UserDetailDialog
        userId={selectedUserId}
        open={selectedUserId !== null}
        authorizationScope={`${user?.authSubject ?? ""}:${user?.sessionId ?? ""}`}
        canManageStatus={canManageStatus}
        reloadKey={detailReload}
        onOpenChange={(open) => { if (!open) setSelectedUserId(null); }}
        onStatusChanged={() => { refresh(); setDetailReload((value) => value + 1); }}
      />
    </AdminPage>
  );
}
