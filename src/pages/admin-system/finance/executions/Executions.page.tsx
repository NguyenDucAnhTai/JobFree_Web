import { AdminDateTimeDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { ExecutionItem, ExecutionsQuery } from "@/api/admin/contracts/finance.schema";
import { executionsUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import { financeStatus } from "../shared/finance-status";
import { financeFilterOptions } from "../shared/finance-filter-options";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
const columns: readonly AdminTableColumn<ExecutionItem>[] = [
  { id: "id", header: "Mã lệnh", cell: (row) => <span className="font-mono text-xs">{row.id}</span> },
  { id: "proposal", header: "Đề nghị", cell: (row) => <span className="font-mono text-xs">{row.proposalId}</span> },
  { id: "amount", header: "Số tiền", align: "end", cell: (row) => <AdminMoneyDisplay value={row.amount} /> },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
  { id: "provider", header: "Mã tham chiếu", cell: (row) => row.providerRef ?? "Chưa có" },
  { id: "date", header: "Cập nhật", cell: (row) => <AdminDateTimeDisplay value={row.updatedAt} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => await executionsUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(query.filters.state && query.filters.state !== "all" ? { state: query.filters.state as ExecutionsQuery["state"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await executionsUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;
export default function ExecutionsPage({ embedded = false }: { embedded?: boolean }) { return <FinanceResourceListPage resourceKey="executions" embedded={embedded} title="Lệnh chuyển tiền" description="Theo dõi trạng thái lệnh. Được tiếp nhận chưa có nghĩa là thanh toán đã hoàn tất." caption="Danh sách lệnh chuyển tiền" columns={columns} loadList={loadList} loadDetail={loadDetail} commandActions dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["READY", "SUBMITTING", "PROCESSING", "SUCCEEDED", "FAILED", "UNKNOWN", "CANCELLED"])] }]} />; }
