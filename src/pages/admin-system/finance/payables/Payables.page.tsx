import { AdminDateTimeDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { PayableItem } from "@/api/admin/contracts/finance.schema";
import { financeStatus } from "../shared/finance-status";
import { payablesUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";

const columns: readonly AdminTableColumn<PayableItem>[] = [
  { id: "worker", header: "Tên đã che", cell: (row) => row.legalNameMasked },
  { id: "job", header: "Mã ca", cell: (row) => <span className="font-mono text-xs">{row.jobId}</span> },
  { id: "amount", header: "Số tiền", align: "end", cell: (row) => <AdminMoneyDisplay value={row.amount} /> },
  { id: "state", header: "Trạng thái khoản", cell: (row) => <AdminStatusBadge {...financeStatus(row.fundsState)} /> },
  { id: "eligible", header: "Đủ điều kiện từ", cell: (row) => <AdminDateTimeDisplay value={row.eligibleAt} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => {
  const eligibleOnly = query.filters.eligibleOnly;
  const result = await payablesUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(eligibleOnly === "true" ? { eligibleOnly: true } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
  return { rows: result.rows, page: result.page };
};
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await payablesUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;

export default function PayablesPage({ embedded = false }: { embedded?: boolean }) {
  return <FinanceResourceListPage resourceKey="payables" embedded={embedded} title="Khoản phải trả" description="Tra cứu khoản chi trả, điều kiện và thông tin ngân hàng đã che." caption="Danh sách khoản phải trả" columns={columns} loadList={loadList} loadDetail={loadDetail} availabilityMessage="Hiện hỗ trợ tra cứu thông tin khoản phải trả." dateRange filters={[{ key: "eligibleOnly", label: "Điều kiện chi trả", options: [{ value: "all", label: "Tất cả khoản" }, { value: "true", label: "Đủ điều kiện" }] }]} />;
}
