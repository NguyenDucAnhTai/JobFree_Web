import { AdminDateTimeDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { ReconciliationItem, ReconciliationItemsQuery } from "@/api/admin/contracts/finance.schema";
import { reconciliationUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import { financeStatus } from "../shared/finance-status";
import { financeFilterOptions } from "../shared/finance-filter-options";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
const columns: readonly AdminTableColumn<ReconciliationItem>[] = [
  { id: "providerRef", header: "Mã đối soát", cell: (row) => <span className="font-mono text-xs">{row.providerRef}</span> },
  { id: "payment", header: "Mã thanh toán", cell: (row) => <span className="font-mono text-xs">{row.paymentId}</span> },
  { id: "expected", header: "Theo hệ thống", align: "end", cell: (row) => <AdminMoneyDisplay value={row.expected} /> },
  { id: "actual", header: "Theo đơn vị", align: "end", cell: (row) => <AdminMoneyDisplay value={row.actual} /> },
  { id: "variance", header: "Chênh lệch", align: "end", cell: (row) => <AdminMoneyDisplay value={row.variance} /> },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
  { id: "cutoff", header: "Thời điểm đối soát", cell: (row) => <AdminDateTimeDisplay value={row.cutoffAt} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => await reconciliationUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(query.filters.state && query.filters.state !== "all" ? { state: query.filters.state as ReconciliationItemsQuery["state"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await reconciliationUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;
export default function ReconciliationPage({ embedded = false }: { embedded?: boolean }) { return <FinanceResourceListPage resourceKey="reconciliation-items" embedded={embedded} title="Đối soát" description="So sánh dữ liệu thanh toán và trạng thái ghi nhận từ nguồn tài chính." caption="Các dòng đối soát" columns={columns} loadList={loadList} loadDetail={loadDetail} availabilityMessage="Chạy đối soát, ghép khớp và xử lý sai lệch chưa khả dụng do Backend chưa đăng ký các API tương ứng." dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["UNMATCHED", "MATCHED", "EXCEPTION", "RESOLVED", "CLOSED"])] }]} />; }
