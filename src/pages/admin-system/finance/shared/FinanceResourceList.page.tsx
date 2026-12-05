import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import type { CursorPage, NumberPage } from "@/api/admin/adminApi.types";
import { AdminAsyncState, AdminDataTable, AdminDateRangeFilter, AdminPage, AdminPageContent, AdminPageHeader, AdminPagination, AdminSelectFilter, AdminTableSkeleton, AdminTableToolbar } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { financeActor } from "../shared/finance.usecase";
import { FinanceCommandActions } from "./FinanceCommandActions";
import { FinanceDetailView } from "./FinanceDetailView";
import { clearResolvedFinanceIntents, financeAuthorizationGeneration, financeIntentRevision, financePendingIntentKeys, isFinanceAuthorizationGenerationCurrent } from "./finance-intent.model";

export type FinanceListRequest = { page: number; cursor?: string; search?: string; filters: Readonly<Record<string, string>>; from?: string; to?: string };
export type FinanceListResponse<T> = { rows: readonly T[]; page: NumberPage } | { rows: readonly T[]; cursor: CursorPage };
export type FinanceFilterOption = { value: string; label: string };
export type FinanceResourceListProps<T extends { id: string }> = {
  title: string;
  description: string;
  caption: string;
  columns: readonly AdminTableColumn<T>[];
  loadList: (scope: string, query: FinanceListRequest, signal: AbortSignal) => Promise<FinanceListResponse<T>>;
  loadDetail: (scope: string, id: string, signal: AbortSignal) => Promise<Record<string, unknown>>;
  commandActions?: boolean;
  headerActions?: ReactNode;
  availabilityMessage?: string;
  detailContent?: (record: Record<string, unknown>, scope: string) => ReactNode;
  filters?: readonly { key: string; label: string; options: readonly FinanceFilterOption[] }[];
  dateRange?: boolean;
  embedded?: boolean;
  resourceKey: string;
};
export function FinanceResourceListPage<T extends { id: string }>({ title, description, caption, columns, loadList, loadDetail, commandActions = false, headerActions, availabilityMessage, detailContent, filters = [], dateRange = false, embedded = false, resourceKey }: FinanceResourceListProps<T>) {
  const status = useAuthStore((state) => state.status); const user = useAuthStore((state) => state.user);
  const authorized = isCurrentAuthorization(status, user); const actor = financeActor(); const scope = actor?.scope;
  const authGeneration = financeAuthorizationGeneration();
  const [page, setPage] = useState(1); const [cursor, setCursor] = useState<string>(); const [searchText, setSearchText] = useState(""); const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({}); const [fromDate, setFromDate] = useState(""); const [toDate, setToDate] = useState("");
  const [reload, setReload] = useState(0); const [result, setResult] = useState<{ key: string; data: FinanceListResponse<T> }>(); const [error, setError] = useState<{ key: string; error: AdminApiError }>();
  const [selected, setSelected] = useState<T | null>(null); const [detail, setDetail] = useState<{ key: string; value: Record<string, unknown> }>(); const [detailError, setDetailError] = useState<{ key: string; error: AdminApiError }>(); const [detailReload, setDetailReload] = useState(0);
  const from = fromDate ? new Date(`${fromDate}T00:00:00+07:00`).toISOString() : undefined; const to = toDate ? new Date(`${toDate}T00:00:00+07:00`).toISOString() : undefined;
  const filtersKey = JSON.stringify(filterValues); const queryKey = `${resourceKey}:${scope ?? "unauthorized"}:${authGeneration}:${page}:${cursor ?? ""}:${search}:${filtersKey}:${from ?? ""}:${to ?? ""}`; const current = result?.key === queryKey ? result.data : null; const currentError = error?.key === queryKey ? error.error : null;
  const selectedKey = `${resourceKey}:${scope ?? "unauthorized"}:${authGeneration}:${selected?.id ?? ""}:${detailReload}`; const currentDetail = detail?.key === selectedKey ? detail.value : null; const currentDetailError = detailError?.key === selectedKey ? detailError.error : null;
  useEffect(() => {
    if (!authorized || !scope) return;
    const controller = new AbortController(); const generation = authGeneration; const query: FinanceListRequest = { page, filters: filterValues, ...(cursor ? { cursor } : {}), ...(search ? { search } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) };
    void loadList(scope, query, controller.signal).then((data) => { if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) { setResult({ key: queryKey, data }); setError(undefined); } }).catch((cause: unknown) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) setError({ key: queryKey, error: cause instanceof AdminApiError ? cause : new AdminApiError("Không thể tải dữ liệu tài chính.", "network") });
    });
    return () => controller.abort();
  }, [authorized, scope, authGeneration, page, cursor, search, filtersKey, filterValues, from, to, reload, queryKey, loadList]);
  useEffect(() => {
    if (searchText.trim() === search) return;
    const timer = window.setTimeout(() => { setSearch(searchText.trim()); setPage(1); setCursor(undefined); }, 350);
    return () => window.clearTimeout(timer);
  }, [searchText, search]);
  useEffect(() => {
    if (!authorized || !scope || !selected) return;
    const controller = new AbortController(); const id = selected.id; const generation = authGeneration; const readStartedRevision = financeIntentRevision(); const pendingKeysAtRead = financePendingIntentKeys(); const key = `${resourceKey}:${scope}:${generation}:${id}:${detailReload}`;
    void loadDetail(scope, id, controller.signal).then((data) => { if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) { if (resourceKey === "executions" && ["SUCCEEDED", "FAILED", "CANCELLED"].includes(String(data.state)) && typeof data.version === "number") clearResolvedFinanceIntents(scope, generation, readStartedRevision, pendingKeysAtRead, "executions", id, data.version); setDetail({ key, value: data }); } }).catch((cause: unknown) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) setDetailError({ key, error: cause instanceof AdminApiError ? cause : new AdminApiError("Không thể tải chi tiết hồ sơ.", "network") });
    });
    return () => controller.abort();
  }, [authorized, scope, authGeneration, selected, detailReload, loadDetail, resourceKey]);
  const content = <>
    {embedded && <div className="mb-4 flex flex-wrap items-center justify-between gap-3">{headerActions}<Button variant="outline" onClick={() => setReload((n) => n + 1)}>Tải lại</Button></div>}
    <form onSubmit={(event) => { event.preventDefault(); setSearch(searchText.trim()); setPage(1); setCursor(undefined); }}><AdminTableToolbar label={`Tìm kiếm và lọc: ${caption}`}><label className="grid gap-1 text-sm">Tìm kiếm<input className="h-9 min-w-64 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3" value={searchText} maxLength={100} onChange={(event) => setSearchText(event.target.value)} /></label>{filters.map((filter) => <AdminSelectFilter key={filter.key} label={filter.label} value={filterValues[filter.key] ?? "all"} options={filter.options} onChange={(value) => { setFilterValues((current) => ({ ...current, [filter.key]: value })); setPage(1); setCursor(undefined); }} />)}{dateRange && <AdminDateRangeFilter label="Khoảng thời gian" from={fromDate} to={toDate} onFromChange={(value) => { setFromDate(value); setPage(1); setCursor(undefined); }} onToChange={(value) => { setToDate(value); setPage(1); setCursor(undefined); }} />}<Button type="submit">Tìm</Button></AdminTableToolbar></form>
    {currentError ? <AdminAsyncState kind="error" error={currentError} onRetry={() => setReload((n) => n + 1)} /> : !current ? <AdminTableSkeleton columns={columns.length + 1} /> : <>
      <AdminDataTable caption={caption} columns={columns} rows={current.rows} getRowId={(row) => row.id} renderRowActions={(row) => <Button size="sm" variant="outline" onClick={() => setSelected(row)}>Chi tiết</Button>} />
      {"cursor" in current ? <AdminPagination kind="cursor" page={current.cursor} onNext={setCursor} /> : <AdminPagination kind="numbered" page={current.page} onPageChange={(value) => { setPage(value); setCursor(undefined); }} />}
      {availabilityMessage && <p className="text-sm text-[var(--admin-muted)]">{availabilityMessage}</p>}
    </>}
    <AdminDialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }} title="Chi tiết hồ sơ tài chính" description="Dữ liệu được cung cấp theo quyền và phạm vi hiện tại." footer={<Button variant="outline" onClick={() => setSelected(null)}>Đóng</Button>}>
      {selected && currentDetailError ? <AdminAsyncState kind="error" error={currentDetailError} onRetry={() => setDetailReload((n) => n + 1)} /> : selected && !currentDetail ? <AdminAsyncState kind="loading" /> : currentDetail && scope && <div className="space-y-4"><FinanceDetailView value={currentDetail} />{detailContent?.(currentDetail, scope)}{commandActions && <FinanceCommandActions key={`${scope}:${authGeneration}:${selected?.id ?? ""}`} record={currentDetail} onSuccess={() => { setReload((n) => n + 1); setDetailReload((n) => n + 1); }} onConflict={() => setDetailReload((n) => n + 1)} onRefresh={() => setDetailReload((n) => n + 1)} />}</div>}
    </AdminDialog>
  </>;
  if (!authorized || !scope) return embedded ? <AdminAsyncState kind="forbidden" /> : <AdminPage><AdminPageContent><AdminAsyncState kind="forbidden" /></AdminPageContent></AdminPage>;
  return embedded ? content : <AdminPage><AdminPageContent><AdminPageHeader title={title} description={description} actions={<><Button variant="outline" onClick={() => setReload((n) => n + 1)}>Tải lại</Button>{headerActions}</>} />{content}</AdminPageContent></AdminPage>;
}
