import { AdminDateTimeDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { PaymentItem, PaymentQuery } from "@/api/admin/contracts/finance.schema";
import { paymentsUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
import { financeStatus } from "../shared/finance-status";
import { financeFilterOptions } from "../shared/finance-filter-options";
const columns: readonly AdminTableColumn<PaymentItem>[] = [
  { id: "code", header: "Mã thanh toán", cell: (row) => <span className="font-mono text-xs">{row.orderCode}</span> },
  { id: "employer", header: "Nhà tuyển dụng", cell: (row) => row.employer.displayName },
  { id: "job", header: "Mã ca", cell: (row) => <span className="font-mono text-xs">{row.jobId}</span> },
  { id: "amount", header: "Số tiền", align: "end", cell: (row) => <AdminMoneyDisplay value={row.amount} /> },
  { id: "provider", header: "Đơn vị", cell: (row) => row.provider },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
  { id: "received", header: "Ghi nhận", cell: (row) => <AdminDateTimeDisplay value={row.receivedAt} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => {
  const result = await paymentsUseCase.list(scope, { pageSize: 20, sort: "-createdAt,id", ...(query.cursor ? { cursor: query.cursor } : {}), ...(query.search ? { search: query.search } : {}), ...(query.filters.state && query.filters.state !== "all" ? { state: query.filters.state as PaymentQuery["state"] } : {}), ...(query.filters.reconciliationState && query.filters.reconciliationState !== "all" ? { reconciliationState: query.filters.reconciliationState as PaymentQuery["reconciliationState"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
  return { rows: result.rows, cursor: result.page };
};
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await paymentsUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;
export default function PaymentsPage({ embedded = false }: { embedded?: boolean }) { return <FinanceResourceListPage resourceKey="payments" embedded={embedded} title="Thanh toán" description="Tra cứu thanh toán và thông tin xác nhận từ hệ thống." caption="Danh sách thanh toán" columns={columns} loadList={loadList} loadDetail={loadDetail} dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["CREATED", "PENDING", "PAID_CONFIRMED", "EXPIRED", "FAILED"])] }, { key: "reconciliationState", label: "Đối soát", options: [{ value: "all", label: "Mọi trạng thái đối soát" }, ...financeFilterOptions(["UNMATCHED", "MATCHED", "EXCEPTION", "MANUAL_REVIEW", "IGNORED", "RESOLVED", "CLOSED"])] }]} />; }
