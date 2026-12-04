import { useEffect, useMemo, useRef, useState } from "react";
import { AdminApiError } from "../../api/admin/adminApiClient.ts";
import {
  AdminAsyncState,
  AdminDataTable,
  AdminPage,
  AdminPageContent,
  AdminPageHeader,
  AdminTableSkeleton,
  AdminTableToolbar,
  formatAdminDateTime,
  type AdminTableColumn,
} from "../../components/admin";
import { AdminSelectFilter } from "../../components/admin/AdminFilterBar";
import { Badge, Tabs } from "../../components/ui/admin-controls";
import { Button } from "../../components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "../../stores";
import { identityReviewApi } from "./identity-review.api";
import type { IdentityReviewItem } from "./identity-review.api";
import { IdentityReviewRevealDialog } from "./IdentityReviewRevealDialog";
import type { IdentityReviewDecision } from "./identity-review.api";
import {
  createIdentityReviewRequestLifecycle,
  isIdentityReviewPageAttemptCurrent,
  getSelectedIdentityReview,
  nextIdentityReviewCursors,
  previousIdentityReviewCursors,
  resetIdentityReviewCursors,
} from "./identity-review.pagination";

const statuses = [
  { value: "pending_review", label: "Chờ duyệt" },
  { value: "approved", label: "Đã duyệt" },
  { value: "rejected", label: "Từ chối" },
] as const;
const roles = [
  { value: "all", label: "Tất cả đối tượng" },
  { value: "worker", label: "Người lao động" },
  { value: "employer", label: "Nhà tuyển dụng" },
] as const;
const pageSizes = [20, 50, 100].map((size) => ({ value: String(size), label: `${size} hồ sơ` }));
const statusLabels: Record<IdentityReviewItem["status"], string> = {
  pending_review: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
};
const statusVariants: Record<IdentityReviewItem["status"], "warning" | "success" | "danger"> = {
  pending_review: "warning",
  approved: "success",
  rejected: "danger",
};

export default function IdentityReviewPage() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const canReview = useAuthStore((state) => state.hasCapability("verification.review"));
  const authorized = isCurrentAuthorization(status, user) && canReview;
  const scope = authorized && user ? `${user.id}:${user.authSubject}:${user.sessionId}` : "";

  return (
    <AdminPage>
      <AdminPageContent>
        <AdminPageHeader title="Xác minh danh tính" description="Quản lý hồ sơ xác minh CCCD của người dùng." />
        <p className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] px-4 py-3 text-sm text-[var(--admin-foreground)]">
          Thông tin danh tính được che mặc định để bảo vệ dữ liệu cá nhân.
        </p>
        <IdentityReviewQueue key={scope || "unauthorized"} scope={scope} authorized={authorized} />
      </AdminPageContent>
    </AdminPage>
  );
}

function IdentityReviewQueue({ scope, authorized }: { scope: string; authorized: boolean }) {
  const [filterStatus, setFilterStatus] = useState("pending_review");
  const [role, setRole] = useState("all");
  const [limit, setLimit] = useState(50);
  const [cursorHistory, setCursorHistory] = useState<readonly (string | undefined)[]>(resetIdentityReviewCursors());
  const [requestRevision, setRequestRevision] = useState(0);
  const [pageState, setPageState] = useState<{
    key: string;
    requestRevision: number;
    items: readonly IdentityReviewItem[];
    nextCursor: string | null;
  } | null>(null);
  const [errorState, setErrorState] = useState<{ key: string; requestVersion: number; error: AdminApiError; pagination: boolean } | null>(null);
  const [selectedItem, setSelectedItem] = useState<{ id: string; key: string; requestRevision: number } | null>(null);
  const [decisionNotice, setDecisionNotice] = useState<{ decision: IdentityReviewDecision; requestRevision: number; refresh: "pending" | "success" | "failed" } | null>(null);
  const requestLifecycle = useRef(createIdentityReviewRequestLifecycle());

  const cursor = cursorHistory[cursorHistory.length - 1];
  const queryKey = JSON.stringify({ scope, status: filterStatus, role, limit, cursor });
  const currentPage = pageState?.key === queryKey ? pageState : null;
  const currentErrorState = errorState?.key === queryKey && errorState.requestVersion === requestRevision ? errorState : null;
  const currentError = currentErrorState?.error ?? null;
  const currentItems = currentPage?.items ?? [];
  const currentPageFresh = isIdentityReviewPageAttemptCurrent(currentPage?.key, currentPage?.requestRevision, queryKey, requestRevision);
  const selected = isIdentityReviewPageAttemptCurrent(selectedItem?.key, selectedItem?.requestRevision, queryKey, requestRevision) && currentPageFresh
    ? getSelectedIdentityReview(currentItems, selectedItem?.id ?? null)
    : null;
  const loading = authorized && !currentPage && !currentError;
  const refreshing = Boolean(currentPage && !currentPageFresh && !currentError);
  const columns = useMemo<AdminTableColumn<IdentityReviewItem>[]>(() => [
    { id: "account", header: "Tên tài khoản", cell: (item) => <span className="font-medium">{item.accountFullNameMasked}</span> },
    { id: "id-name", header: "Họ tên trên CCCD", cell: (item) => item.idFullNameMasked },
    { id: "id-number", header: "Số CCCD", cell: (item) => <span className="font-mono text-xs">{item.maskedIdNumber}</span> },
    { id: "birth", header: "Ngày sinh", cell: (item) => item.dateOfBirthMasked },
    { id: "role", header: "Đối tượng", cell: (item) => item.role === "worker" ? "Người lao động" : "Nhà tuyển dụng" },
    { id: "submitted", header: "Ngày gửi", cell: (item) => <time dateTime={item.submittedAt}>{formatAdminDateTime(item.submittedAt)}</time> },
    { id: "status", header: "Trạng thái", cell: (item) => <Badge variant={statusVariants[item.status]}>{statusLabels[item.status]}</Badge> },
  ], []);

  useEffect(() => {
    if (!authorized || !scope) return;
    const request = requestLifecycle.current.begin(scope);
    void identityReviewApi.list({
      status: filterStatus as "pending_review" | "approved" | "rejected",
      ...(role === "all" ? {} : { role: role as "worker" | "employer" }),
      ...(cursor ? { cursor } : {}),
      limit,
    }, request.signal).then((page) => {
      const currentAuth = currentAuthorizationScope();
      if (!request.isCurrent(currentAuth)) return;
      setPageState({ key: queryKey, requestRevision, items: page.items, nextCursor: page.nextCursor });
      setErrorState(null);
      setDecisionNotice((notice) => notice
        ? notice.requestRevision === requestRevision ? { ...notice, refresh: "success" } : null
        : null);
    }).catch((error: unknown) => {
      if (!request.isCurrent(currentAuthorizationScope())) return;
      const apiError = error instanceof AdminApiError ? error : new AdminApiError("The request failed unexpectedly.", "network");
      if (apiError.kind === "cancelled") return;
      setDecisionNotice((notice) => notice?.requestRevision === requestRevision ? { ...notice, refresh: "failed" } : notice);
      if (apiError.kind === "validation" && cursor) {
      setErrorState({ key: queryKey, requestVersion: requestRevision, error: apiError, pagination: true });
        return;
      }
      setErrorState({ key: queryKey, requestVersion: requestRevision, error: apiError, pagination: false });
    });
    return () => request.cancel();
  }, [authorized, scope, filterStatus, role, limit, cursor, queryKey, requestRevision]);

  function resetFilters() {
    setCursorHistory(resetIdentityReviewCursors());
    setSelectedItem(null);
    setRequestRevision((revision) => revision + 1);
  }

  function handleDecisionConfirmed(decision: IdentityReviewDecision) {
    const nextRevision = requestRevision + 1;
    setSelectedItem(null);
    setDecisionNotice({ decision, requestRevision: nextRevision, refresh: "pending" });
    setRequestRevision(nextRevision);
  }

  const decisionLabel = decisionNotice?.decision === "approve" ? "phê duyệt" : "từ chối";

  if (!authorized) return <AdminAsyncState kind="forbidden" />;

  return (
    <div className="space-y-5">
      {decisionNotice && (
        <div role="status" aria-live="polite" className="rounded-md border border-[var(--admin-success)]/30 bg-green-50 px-4 py-3 text-sm text-green-950">
          {decisionNotice.refresh === "pending"
            ? `Đã ghi nhận quyết định ${decisionLabel}. Đang làm mới danh sách.`
            : decisionNotice.refresh === "success"
              ? `Đã ghi nhận quyết định ${decisionLabel}; danh sách đã được tải lại.`
              : `Đã ghi nhận quyết định ${decisionLabel}, nhưng chưa tải lại được danh sách. Hãy làm mới để đối chiếu trạng thái.`}
        </div>
      )}
      <section aria-label="Lọc hồ sơ xác minh" className="space-y-4">
        <Tabs
          label="Trạng thái hồ sơ"
          value={filterStatus}
          onValueChange={(value) => { setFilterStatus(value); resetFilters(); }}
          tabs={statuses.map((tab) => ({ ...tab, content: <span className="sr-only">Đang lọc: {tab.label}</span> }))}
        />
        <AdminTableToolbar label="Bộ lọc hồ sơ xác minh" actions={
          <Button variant="outline" onClick={() => { setSelectedItem(null); setRequestRevision((revision) => revision + 1); }} disabled={loading || refreshing}>Làm mới</Button>
        }>
          <AdminSelectFilter label="Nhóm tài khoản" value={role} options={roles} onChange={(value) => { setRole(value); resetFilters(); }} />
          <AdminSelectFilter label="Số hồ sơ" value={String(limit)} options={pageSizes} onChange={(value) => { setLimit(Number(value)); resetFilters(); }} />
        </AdminTableToolbar>
      </section>
      <section aria-label="Danh sách hồ sơ xác minh" className="min-h-56 space-y-4">
        {loading && <AdminTableSkeleton columns={7} />}
        {currentError && currentErrorState?.pagination && (
          <div role="alert" className="space-y-3 rounded-md border border-[var(--admin-border)] bg-[var(--admin-secondary)] p-4">
            <p className="text-sm">Không thể tiếp tục phân trang với lựa chọn hiện tại.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => { setCursorHistory(resetIdentityReviewCursors()); setSelectedItem(null); setErrorState(null); setRequestRevision((revision) => revision + 1); }}>Về trang đầu</Button>
              <Button onClick={() => setRequestRevision((revision) => revision + 1)} disabled={loading || refreshing}>Thử lại</Button>
            </div>
          </div>
        )}
        {currentError && !currentErrorState?.pagination && <AdminAsyncState kind="error" error={currentError} onRetry={() => { setSelectedItem(null); setRequestRevision((revision) => revision + 1); }} />}
        {currentPage && (
          <AdminDataTable
            caption="Hồ sơ xác minh danh tính đã che thông tin"
            columns={columns}
            rows={currentItems}
            getRowId={(item) => item.submissionId}
            isRefreshing={refreshing}
            emptyKind="empty"
            renderRowActions={(item) => <Button type="button" variant="outline" size="sm" disabled={!currentPageFresh} onClick={() => setSelectedItem({ id: item.submissionId, key: queryKey, requestRevision })}>Xem hồ sơ</Button>}
          />
        )}
      </section>
      <nav aria-label="Phân trang hồ sơ xác minh" className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-[var(--admin-muted)]">Trang {cursorHistory.length} · tối đa {limit} hồ sơ</span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={cursorHistory.length <= 1 || !currentPageFresh || refreshing} onClick={() => { setCursorHistory(previousIdentityReviewCursors(cursorHistory)); setSelectedItem(null); setRequestRevision((revision) => revision + 1); }}>Trang trước</Button>
          <Button type="button" variant="outline" size="sm" disabled={!currentPageFresh || !currentPage?.nextCursor || cursorHistory.includes(currentPage?.nextCursor ?? "") || refreshing} onClick={() => { setCursorHistory(nextIdentityReviewCursors(cursorHistory, currentPage?.nextCursor ?? null)); setSelectedItem(null); setRequestRevision((revision) => revision + 1); }}>Trang sau</Button>
        </div>
      </nav>
      {selected && <IdentityReviewRevealDialog
        key={`${scope}:${queryKey}:${requestRevision}:${selected.submissionId}`}
        item={selected}
        open
        scope={scope}
        getCurrentScope={currentAuthorizationScope}
        isActionable={currentPageFresh}
        onRefresh={() => { setSelectedItem(null); setRequestRevision((revision) => revision + 1); }}
        onOpenChange={(open) => { if (!open) setSelectedItem(null); }}
        onDecisionConfirmed={handleDecisionConfirmed}
      />}
    </div>
  );
}

function currentAuthorizationScope() {
  const state = useAuthStore.getState();
  const { user } = state;
  if (!isCurrentAuthorization(state.status, user) || !state.hasCapability("verification.review")) return "";
  return `${user.id}:${user.authSubject}:${user.sessionId}`;
}

