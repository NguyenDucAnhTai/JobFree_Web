import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import type { JobItem, JobTab } from "@/api/admin/contracts/job-management.schema";
import { AdminPage, AdminPageContent, AdminPageHeader, type AdminTableColumn } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { JobFilters } from "./components/JobFilters";
import { JobStatusTabs } from "./components/JobStatusTabs";
import { JobTable } from "./components/JobTable";
import { getJobTableColumns } from "./models/job-table-columns";
import { JobDetailDialog } from "./components/JobDetailDialog";
import { getJobRegionOptionsUseCase, getJobServiceOptionsUseCase, getJobStateTabsUseCase, listJobsUseCase } from "./usecases";

const asApiError = (error: unknown) => error instanceof AdminApiError ? error : new AdminApiError("Không thể tải dữ liệu ca làm.", "network");

export default function JobManagementPage() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const actorScope = isCurrentAuthorization(status, user) && user ? `${user.id}:${user.authSubject}:${user.sessionId}` : "";
  const authorized = Boolean(actorScope && hasCapability("operations.dashboard.read"));
  const [tab, setTab] = useState<JobTab>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [regionId, setRegionId] = useState("");
  const [riskOnly, setRiskOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [refresh, setRefresh] = useState(0);
  const [listResult, setListResult] = useState<{ key: string; rows: readonly JobItem[]; page: { page: number; pageSize: number; totalCount: number; totalPages: number } } | null>(null);
  const [listError, setListError] = useState<{ key: string; error: AdminApiError } | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [tabsResult, setTabsResult] = useState<{ key: string; counts: ReadonlyMap<JobTab, number | null> } | null>(null);
  const [tabsError, setTabsError] = useState<{ key: string; error: AdminApiError } | null>(null);
  const [tabsLoading, setTabsLoading] = useState(false);
  const [services, setServices] = useState<readonly { value: string; label: string }[]>([]);
  const [regions, setRegions] = useState<readonly { value: string; label: string }[]>([]);
  const [optionsError, setOptionsError] = useState<AdminApiError | null>(null);
  const [selected, setSelected] = useState<JobItem | null>(null);
  const [selectionScope, setSelectionScope] = useState(actorScope);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [hasPendingIntent, setHasPendingIntent] = useState(false);
  const [mutationNotice, setMutationNotice] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    void Promise.all([getJobServiceOptionsUseCase(controller.signal), getJobRegionOptionsUseCase(controller.signal)])
      .then(([serviceResult, regionResult]) => {
        const latest = useAuthStore.getState();
        const currentScope = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
        if (controller.signal.aborted || currentScope !== actorScope || !latest.hasCapability("operations.dashboard.read")) return;
        setServices(serviceResult.data.items.filter((item) => item.isActive).map((item) => ({ value: item.id, label: item.label })));
        setRegions(regionResult.data.items.filter((item) => item.isActive).map((item) => ({ value: item.id, label: item.label })));
        setOptionsError(null);
      }).catch((error: unknown) => { if (!controller.signal.aborted) setOptionsError(asApiError(error)); });
    return () => controller.abort();
  }, [authorized, actorScope, refresh]);

  const listKey = JSON.stringify([actorScope, search, serviceId, regionId, riskOnly, tab, page, pageSize]);
  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    const key = listKey;
    void Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setListLoading(true);
      setListError(null);
      return listJobsUseCase({ page, pageSize, sort: "-createdAt,id", ...(search ? { search } : {}), ...(serviceId ? { serviceId } : {}), ...(regionId ? { regionId } : {}), ...(riskOnly ? { riskOnly: true } : {}), ...(tab !== "ALL" ? { stateTab: tab } : {}) }, controller.signal);
    }).then((result) => {
      if (!result || controller.signal.aborted) return;
      const latest = useAuthStore.getState();
      const currentScope = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (currentScope !== actorScope || !latest.hasCapability("operations.dashboard.read")) return;
      setListResult({ key, rows: result.data, page: result.page });
    }).catch((error: unknown) => { if (!controller.signal.aborted) setListError({ key, error: asApiError(error) }); })
      .finally(() => { if (!controller.signal.aborted) setListLoading(false); });
    return () => controller.abort();
  }, [authorized, actorScope, listKey, search, serviceId, regionId, riskOnly, tab, page, pageSize, refresh]);

  const tabsKey = JSON.stringify([actorScope, search, serviceId, regionId]);
  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController();
    const key = tabsKey;
    void Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setTabsLoading(true);
      setTabsError(null);
      return getJobStateTabsUseCase({ ...(search ? { search } : {}), ...(serviceId ? { serviceId } : {}), ...(regionId ? { regionId } : {}) }, controller.signal);
    }).then((result) => {
      if (!result || controller.signal.aborted) return;
      const latest = useAuthStore.getState();
      const currentScope = isCurrentAuthorization(latest.status, latest.user) && latest.user ? `${latest.user.id}:${latest.user.authSubject}:${latest.user.sessionId}` : "";
      if (currentScope !== actorScope || !latest.hasCapability("operations.dashboard.read")) return;
      setTabsResult({ key, counts: new Map(result.data.tabs.map((item) => [item.key, item.count])) });
    }).catch((error: unknown) => { if (!controller.signal.aborted) setTabsError({ key, error: asApiError(error) }); })
      .finally(() => { if (!controller.signal.aborted) setTabsLoading(false); });
    return () => controller.abort();
  }, [authorized, actorScope, tabsKey, search, serviceId, regionId, refresh]);

  const columns = useMemo<readonly AdminTableColumn<JobItem>[]>(() => getJobTableColumns(), []);
  const visibleList = listResult?.key === listKey ? listResult : null;
  const visibleListError = listError?.key === listKey ? listError.error : null;
  const visibleTabs = tabsResult?.key === tabsKey ? tabsResult.counts : new Map<JobTab, number | null>();
  const visibleTabsError = tabsError?.key === tabsKey ? tabsError.error : null;
  const activeSelected = selectionScope === actorScope ? selected : null;
  const activePending = selectionScope === actorScope && hasPendingIntent;
  const activeMutationNotice = selectionScope === actorScope ? mutationNotice : "";
  const refreshAll = () => setRefresh((value) => value + 1);
  const resetPage = () => setPage(1);

  return <AdminPage><AdminPageContent>
    <AdminPageHeader title="Ca làm" description="Theo dõi trạng thái ca, phân công người lao động và lịch sử vận hành." actions={<Button variant="outline" onClick={refreshAll}><RefreshCw size={16} aria-hidden="true" />Làm mới</Button>} />
    {!authorized ? <p role="alert" className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 text-sm">Phiên hiện tại không có quyền xem danh sách ca.</p> : <div key={actorScope} className="space-y-4">
      {optionsError && <p role="status" className="text-sm text-[var(--admin-warning)]">Danh sách dịch vụ hoặc khu vực chưa tải được. <button className="underline" onClick={refreshAll}>Thử lại</button></p>}
      {visibleTabsError && <p role="status" className="text-sm text-[var(--admin-warning)]">Số lượng theo trạng thái hiện chưa khả dụng. <button className="underline" onClick={refreshAll}>Thử lại</button></p>}
      <JobStatusTabs value={tab} onChange={(value) => { setTab(value); resetPage(); }} counts={visibleTabs} loading={tabsLoading || tabsResult?.key !== tabsKey || searchInput.trim() !== search} />
      <JobFilters searchInput={searchInput} onSearchChange={(value) => { setSearchInput(value); resetPage(); }} serviceId={serviceId} onServiceChange={(value) => { setServiceId(value); resetPage(); }} regionId={regionId} onRegionChange={(value) => { setRegionId(value); resetPage(); }} riskOnly={riskOnly} onRiskOnlyChange={(value) => { setRiskOnly(value); resetPage(); }} pageSize={pageSize} onPageSizeChange={(value) => { setPageSize(value); resetPage(); }} services={services} regions={regions} onClear={() => { setSearchInput(""); setSearch(""); setServiceId(""); setRegionId(""); setRiskOnly(false); resetPage(); }} />
      {activePending && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--admin-warning)] bg-[var(--admin-secondary)] p-3 text-sm"><span>Có thao tác đang chờ đối soát. Mã lệnh và nội dung đã được giữ nguyên.</span><Button size="sm" variant="outline" onClick={() => setDetailOpen(true)}>Mở lại chi tiết ca</Button></div>}
      {activeMutationNotice && <p role="status" className="rounded-md border border-[var(--admin-success)] bg-[var(--admin-surface)] p-3 text-sm">{activeMutationNotice} Việc tải lại danh sách được thông báo riêng bên dưới.</p>}
      <JobTable rows={visibleList?.rows ?? null} page={visibleList?.page ?? null} loading={listLoading || !visibleList} refreshing={listLoading && Boolean(visibleList)} error={visibleListError} columns={columns} onRetry={refreshAll} onPageChange={setPage} onOpen={(item) => { if (activePending && activeSelected?.id !== item.id) return; if (selectionScope !== actorScope) { setHasPendingIntent(false); setMutationNotice(""); } setSelectionScope(actorScope); setSelected(item); setDetailOpen(true); }} />
      {activeSelected && <JobDetailDialog key={`${activeSelected.id}:${actorScope}`} jobId={activeSelected.id} jobCode={activeSelected.code} actorScope={actorScope} open={detailOpen} onClose={() => setDetailOpen(false)} onUpdated={() => { refreshAll(); setDetailRefresh((value) => value + 1); }} onApplied={setMutationNotice} onPendingChange={setHasPendingIntent} refreshKey={detailRefresh} />}
    </div>}
  </AdminPageContent></AdminPage>;
}
