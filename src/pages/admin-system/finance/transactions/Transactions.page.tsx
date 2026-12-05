import { AdminDateTimeDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { TransactionItem, TransactionQuery } from "@/api/admin/contracts/finance.schema";
import { transactionsUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
import { financeStatus } from "../shared/finance-status";
import { financeEnumLabel, financeFilterOptions } from "../shared/finance-filter-options";
const columns: readonly AdminTableColumn<TransactionItem>[] = [
  { id: "ref", header: "Mã giao dịch", cell: (row) => <span className="font-mono text-xs">{row.reference}</span> },
  { id: "type", header: "Loại", cell: (row) => financeEnumLabel(row.type) },
  { id: "subject", header: "Đối tượng", cell: (row) => row.subject.displayName },
  { id: "amount", header: "Số tiền", align: "end", cell: (row) => <AdminMoneyDisplay value={row.amount} /> },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
  { id: "date", header: "Thời gian", cell: (row) => <AdminDateTimeDisplay value={row.occurredAt} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => {
  const result = await transactionsUseCase.list(scope, { pageSize: 20, sort: "-occurredAt,id", ...(query.cursor ? { cursor: query.cursor } : {}), ...(query.search ? { search: query.search } : {}), ...(query.filters.type && query.filters.type !== "all" ? { type: query.filters.type as TransactionQuery["type"] } : {}), ...(query.filters.state && query.filters.state !== "all" ? { state: query.filters.state as TransactionQuery["state"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
  return { rows: result.rows, cursor: result.page };
};
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await transactionsUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;
export default function TransactionsPage({ embedded = false }: { embedded?: boolean }) { return <FinanceResourceListPage resourceKey="transactions" embedded={embedded} title="Giao dịch" description="Đối chiếu các giao dịch và bút toán sổ cái liên quan." caption="Danh sách giao dịch" columns={columns} loadList={loadList} loadDetail={loadDetail} dateRange filters={[{ key: "type", label: "Loại giao dịch", options: [{ value: "all", label: "Mọi loại" }, ...financeFilterOptions(["PAYMENT", "PAYOUT", "REFUND", "PLATFORM_FEE", "ADJUSTMENT"])] }, { key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["PENDING", "PROCESSING", "SUCCEEDED", "FAILED", "UNKNOWN"])] }]} />; }
