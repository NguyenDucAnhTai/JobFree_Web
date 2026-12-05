import { AdminDateTimeDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { ReceivableItem, ReceivablesQuery } from "@/api/admin/contracts/finance.schema";
import { receivablesUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import { financeStatus } from "../shared/finance-status";
import { financeFilterOptions } from "../shared/finance-filter-options";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
const columns: readonly AdminTableColumn<ReceivableItem>[] = [
  { id: "id", header: "Mã công nợ", cell: (row) => <span className="font-mono text-xs">{row.id}</span> },
  { id: "worker", header: "Người lao động", cell: (row) => row.worker.displayName },
  { id: "job", header: "Mã ca", cell: (row) => <span className="font-mono text-xs">{row.jobId}</span> },
  { id: "amount", header: "Số tiền gốc", align: "end", cell: (row) => <AdminMoneyDisplay value={row.amount} /> },
  { id: "outstanding", header: "Còn phải thu", align: "end", cell: (row) => <AdminMoneyDisplay value={row.outstanding} /> },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
  { id: "date", header: "Cập nhật", cell: (row) => <AdminDateTimeDisplay value={row.updatedAt} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => await receivablesUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(query.filters.state && query.filters.state !== "all" ? { state: query.filters.state as ReceivablesQuery["state"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await receivablesUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;
export default function ReceivablesPage({ embedded = false }: { embedded?: boolean }) { return <FinanceResourceListPage resourceKey="receivables" embedded={embedded} title="Công nợ" description="Theo dõi khoản phải thu và số dư do Backend cung cấp." caption="Danh sách công nợ" columns={columns} loadList={loadList} loadDetail={loadDetail} availabilityMessage="Thao tác công nợ chưa khả dụng do Backend chưa đăng ký API tương ứng." dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["ACTIVE", "PARTIALLY_SETTLED", "SETTLED", "WRITTEN_OFF"])] }]} />; }
