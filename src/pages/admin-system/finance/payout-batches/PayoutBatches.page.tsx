import { AdminDateDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { PayoutBatchItem, PayoutBatchesQuery } from "@/api/admin/contracts/finance.schema";
import { financeFilterOptions } from "../shared/finance-filter-options";
import { financeStatus } from "../shared/finance-status";
import { payoutBatchesUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
import { PayoutBatchPayables } from "./PayoutBatchPayables";

const columns: readonly AdminTableColumn<PayoutBatchItem>[] = [
  { id: "date", header: "Ngày chi trả", cell: (row) => <AdminDateDisplay value={row.localDate} /> },
  { id: "count", header: "Số khoản", cell: (row) => row.itemCount },
  { id: "total", header: "Tổng số tiền", align: "end", cell: (row) => <AdminMoneyDisplay value={row.total} /> },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => {
  const state = query.filters.state;
  const result = await payoutBatchesUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(state && state !== "all" ? { state: state as PayoutBatchesQuery["state"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
  return { rows: result.rows, page: result.page };
};
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await payoutBatchesUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;

export default function PayoutBatchesPage({ embedded = false }: { embedded?: boolean }) {
  return <FinanceResourceListPage resourceKey="payout-batches" embedded={embedded} title="Đợt chi trả" description="Theo dõi tổng hợp các khoản theo đợt và trạng thái do Backend cung cấp." caption="Danh sách đợt chi trả" columns={columns} loadList={loadList} loadDetail={loadDetail} detailContent={(record, scope) => <PayoutBatchPayables key={String(record.id)} scope={scope} payableIds={Array.isArray(record.payableIds) ? record.payableIds.filter((id): id is string => typeof id === "string") : []} />} availabilityMessage="Chức năng tạo và gửi đợt chi trả chưa khả dụng." dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["DRAFT", "PROPOSED", "APPROVED", "SUBMITTED", "PAID_OUT", "FAILED", "UNKNOWN", "CANCELLED"])] }]} />;
}
