import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { RefreshCw } from "lucide-react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { caseCreateRequestSchema } from "@/api/admin/contracts/case-management.schema";
import type { CaseCreateRequest, CaseItem, CasesQuery } from "@/api/admin/contracts/case-management.schema";
import { AdminAsyncState, AdminPage, AdminPageContent, AdminPageHeader, AdminPagination, AdminTableSkeleton } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { acquireCaseMutationLock, actorScope, caseSeverities, caseTypes, clearCaseIntent, getCaseIntent, getOrCreateCaseIntent, markCaseIntentDispatched, setActiveCaseIntentScope, subscribeCaseIntents, updateCaseIntent } from "./models/case-management.model";
import type { AnyCaseIntent } from "./models/case-management.model";
import { CreateCaseDialog } from "./components/CreateCaseDialog";
import type { CreateCaseForm } from "./components/CreateCaseDialog";
import { CaseDetailDialog } from "./components/CaseDetailDialog";
import { CaseFilters } from "./components/CaseFilters";
import { CaseStatusTabs } from "./components/CaseStatusTabs";
import { CaseTable } from "./components/CaseTable";
import { currentCaseActor, createCaseUseCase, listCasesUseCase } from "./usecases/caseManagement.usecase";

const initialForm: CreateCaseForm = { type: "SUPPORT", severity: "MEDIUM", subject: "", description: "" };
function errorFor(error: unknown) { return error instanceof AdminApiError ? error : new AdminApiError("Không thể hoàn tất yêu cầu.", "network"); }
function createMutationFailure(error: unknown, intent: AnyCaseIntent, replay: boolean) {
  const failure = errorFor(error); const conflict = ["IDEMPOTENCY_CONFLICT", "IDEMPOTENCY_KEY_REUSED"].includes(failure.backendCode ?? "");
  if (conflict) { updateCaseIntent(intent, "conflict"); return "Mã yêu cầu bị xung đột. Không gửi lại hoặc tạo mã mới; hãy nhờ quản trị viên đối soát."; }
  if (replay) { updateCaseIntent(intent, "uncertain"); return "Chưa xác định được kết quả trước đó. Yêu cầu và mã gửi được giữ nguyên để đối chiếu; không tạo yêu cầu mới."; }
  const rejected = [400, 401, 403, 404, 422].includes(failure.status ?? -1) || (failure.status === 412 && failure.backendCode === "ETAG_MISMATCH") || (failure.status === 409 && ["VERSION_CONFLICT", "INVALID_STATE"].includes(failure.backendCode ?? ""));
  if (rejected) { clearCaseIntent(intent); return failure.status === 401 ? "Phiên quản trị đã hết hạn." : failure.status === 403 ? "Bạn không có quyền thực hiện thao tác này." : "Hồ sơ chưa được tạo. Hãy kiểm tra và chỉnh sửa yêu cầu trước khi gửi lại."; }
  updateCaseIntent(intent, "uncertain"); return "Chưa xác định được kết quả. Có thể đóng hộp thoại nhưng không tải lại trang; yêu cầu và mã gửi chỉ được giữ trong phiên hiện tại.";
}

export default function CaseManagementPage({ portal = "system" }: { portal?: "system" | "staff" }) {
  const auth = useAuthStore(); const authorized = isCurrentAuthorization(auth.status, auth.user) && auth.hasCapability("support.case.manage");
  const scope = authorized && auth.user ? actorScope({ actorId: auth.user.id, authSubject: auth.user.authSubject, sessionId: auth.user.sessionId }) : "";
  const [tab, setTab] = useState("ALL"); const [type, setType] = useState("ALL"); const [severity, setSeverity] = useState("ALL");
  const [searchInput, setSearchInput] = useState(""); const [search, setSearch] = useState(""); const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(20); const [reload, setReload] = useState(0);
  const [list, setList] = useState<{ key: string; rows: CaseItem[]; page: { page: number; pageSize: number; totalCount: number; totalPages: number } } | null>(null); const [listError, setListError] = useState<AdminApiError | null>(null); const [loading, setLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<{ scope: string; item: CaseItem } | null>(null); const selected = selectedState?.scope === scope ? selectedState.item : null;
  const [createOpen, setCreateOpen] = useState(false); const [createError, setCreateError] = useState(""); const [creating, setCreating] = useState(false); const createBusyRef = useRef(false); const [refreshAfterCommand, setRefreshAfterCommand] = useState(false);
  const savedCreate = useSyncExternalStore(subscribeCaseIntents, () => getCaseIntent(scope, null, "create") as { payload: CaseCreateRequest; status: "pending" | "uncertain" | "conflict" } | undefined, () => undefined);
  const [createFormState, setCreateFormState] = useState<{ scope: string; form: CreateCaseForm }>(() => ({ scope, form: savedCreate ? { type: savedCreate.payload.type, severity: savedCreate.payload.severity, subject: savedCreate.payload.subject, description: savedCreate.payload.description } : initialForm }));
  const createForm = createFormState.scope === scope ? createFormState.form : savedCreate ? { type: savedCreate.payload.type, severity: savedCreate.payload.severity, subject: savedCreate.payload.subject, description: savedCreate.payload.description } : initialForm;
  const setCreateForm = (form: CreateCaseForm) => setCreateFormState({ scope, form });
  const previousScope = useRef(scope); const mounted = useRef(true);
  const listKey = JSON.stringify([scope, tab, type, severity, search, page, pageSize]); const currentList = list?.key === listKey ? list : null; const searchPending = searchInput.trim() !== search;
  const createIntent = savedCreate;

  useEffect(() => {
    const syncIntentScope = () => {
      const current = useAuthStore.getState();
      const next = isCurrentAuthorization(current.status, current.user) && current.user && current.hasCapability("support.case.manage")
        ? actorScope({ actorId: current.user.id, authSubject: current.user.authSubject, sessionId: current.user.sessionId }) : "";
      setActiveCaseIntentScope(next);
    };
    syncIntentScope();
    return useAuthStore.subscribe(syncIntentScope);
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300); return () => window.clearTimeout(timer); }, [searchInput]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (previousScope.current === scope) return;
    previousScope.current = scope; setCreateOpen(false); setCreateError(""); setSelectedState(null); setRefreshAfterCommand(false); setListError(null);
  }, [scope]);
  useEffect(() => {
    if (!authorized) return;
    const controller = new AbortController(); const key = listKey;
    const query: CasesQuery = { page, pageSize, sort: "-createdAt,id", ...(tab !== "ALL" ? { state: tab as CasesQuery["state"] } : {}), ...(type !== "ALL" ? { type: type as CasesQuery["type"] } : {}), ...(severity !== "ALL" ? { severity: severity as CasesQuery["severity"] } : {}), ...(search ? { search } : {}) };
    void Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setLoading(true); setListError(null);
      return listCasesUseCase(scope, query, controller.signal);
    }).then((result) => {
      if (!result) return;
      const actor = currentCaseActor(); if (!controller.signal.aborted && actor && actorScope(actor) === scope && key === listKey) { setList({ key, ...result }); setRefreshAfterCommand(false); }
    }).catch((failure: unknown) => { if (!controller.signal.aborted) setListError(errorFor(failure)); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [authorized, scope, listKey, page, pageSize, tab, type, severity, search, reload]);

  async function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const actor = currentCaseActor(); if (createBusyRef.current || !actor || actorScope(actor) !== scope) return;
    const parsed = caseCreateRequestSchema.safeParse({ type: createForm.type, severity: createForm.severity, subject: createForm.subject.trim(), description: createForm.description.trim(), evidenceIds: [] });
    if (!parsed.success) { setCreateError("Hãy kiểm tra tiêu đề, mô tả và các thông tin bắt buộc."); return; }
    const allowedType = caseTypes.includes(parsed.data.type); const allowedSeverity = caseSeverities.includes(parsed.data.severity);
    if (!allowedType || !allowedSeverity) { setCreateError("Hãy kiểm tra lại loại hồ sơ hoặc mức độ đã chọn."); return; }
    const existing = getCaseIntent(scope, null, "create");
    if (existing?.status === "pending" || existing?.status === "conflict") { setCreateError("Yêu cầu trước đó chưa được giải quyết. Hãy đợi hoặc đối soát trước khi tiếp tục."); return; }
    let intent;
    try { intent = getOrCreateCaseIntent(actor, null, "CREATE", parsed.data, null, "create"); }
    catch { setCreateError("Yêu cầu tạo hồ sơ trước đó chưa được giải quyết. Hãy đối soát yêu cầu ban đầu trước."); return; }
    if (intent.status === "conflict") return;
    const release = acquireCaseMutationLock(intent); if (!release || createBusyRef.current) { if (!existing) clearCaseIntent(intent); return; }
    const replay = intent.attempts > 0;
    createBusyRef.current = true; setCreating(true); setCreateError("");
    try {
      const current = currentCaseActor(); if (!current || actorScope(current) !== scope) throw new AdminApiError("Quyền xử lý hồ sơ đã thay đổi.", "forbidden");
      const dispatched = markCaseIntentDispatched(intent); if (!dispatched) return;
      const created = await createCaseUseCase(scope, parsed.data, dispatched.key);
      clearCaseIntent(intent);
      const after = currentCaseActor(); if (mounted.current && after && actorScope(after) === scope) { setCreateOpen(false); setCreateForm(initialForm); setSelectedState({ scope, item: created }); setPage(1); setRefreshAfterCommand(true); setReload((value) => value + 1); }
    } catch (failure) {
      const message = createMutationFailure(failure, intent, replay); const after = currentCaseActor(); if (mounted.current && after && actorScope(after) === scope) setCreateError(message);
    } finally { release(); createBusyRef.current = false; const after = currentCaseActor(); if (mounted.current && after && actorScope(after) === scope) setCreating(false); }
  }

  if (!authorized) return <AdminPage><AdminPageContent><AdminPageHeader title="Vụ việc & hỗ trợ" description="Quản lý hồ sơ sự cố và hỗ trợ." /><AdminAsyncState kind="forbidden" /></AdminPageContent></AdminPage>;
  const filtered = Boolean(search || tab !== "ALL" || type !== "ALL" || severity !== "ALL");
  return <AdminPage><AdminPageContent>
      <AdminPageHeader title="Vụ việc & hỗ trợ" description={portal === "staff" ? "Theo dõi và xử lý hồ sơ trong phạm vi được giao." : "Theo dõi và xử lý hồ sơ sự cố, hỗ trợ và khiếu nại."} actions={<><Button variant="outline" onClick={() => setReload((value) => value + 1)}><RefreshCw size={16} aria-hidden="true" />Làm mới</Button><Button onClick={() => { setCreateError(""); setCreateOpen(true); }}>{createIntent ? "Tiếp tục tạo hồ sơ" : "Tạo hồ sơ"}</Button></>} />
    {refreshAfterCommand && listError && <p role="status" className="rounded-md border border-[var(--admin-warning)] p-3 text-sm">Thao tác đã được xác nhận nhưng danh sách chưa tải lại được. Hãy tải lại để xem trạng thái mới. <Button variant="outline" size="sm" onClick={() => setReload((value) => value + 1)}>Tải lại danh sách</Button></p>}
    <CaseStatusTabs value={tab} onChange={(value) => { setTab(value); setPage(1); }} />
    <CaseFilters search={searchInput} onSearch={(value) => { setSearchInput(value); setPage(1); }} type={type} onType={(value) => { setType(value); setPage(1); }} severity={severity} onSeverity={(value) => { setSeverity(value); setPage(1); }} pageSize={pageSize} onPageSize={(value) => { setPageSize(value); setPage(1); }} onReset={() => { setSearchInput(""); setSearch(""); setType("ALL"); setSeverity("ALL"); setTab("ALL"); setPage(1); }} />
    <section aria-label="Danh sách vụ việc" className="min-h-60 space-y-4">{((loading && !currentList) || searchPending) && <AdminTableSkeleton columns={7} />}{listError && <AdminAsyncState kind="error" error={listError} onRetry={() => setReload((value) => value + 1)} />}{currentList && !searchPending && <CaseTable rows={currentList.rows} refreshing={loading} filtered={filtered} onOpen={(item) => { setSelectedState({ scope, item }); setRefreshAfterCommand(false); }} />}{currentList && !searchPending && <AdminPagination kind="numbered" page={currentList.page} onPageChange={setPage} />}</section>
    <CreateCaseDialog open={createOpen} onOpenChange={setCreateOpen} form={createForm} onForm={setCreateForm} error={createError} busy={creating} intentStatus={createIntent?.status} onSubmit={(submitEvent) => void submitCreate(submitEvent)} />
    {selected && <CaseDetailDialog key={`${scope}:${selected.id}`} item={selected} scope={scope} onClose={() => setSelectedState(null)} onChanged={() => { setSelectedState(null); setRefreshAfterCommand(true); setReload((value) => value + 1); }} />}
  </AdminPageContent></AdminPage>;
}
