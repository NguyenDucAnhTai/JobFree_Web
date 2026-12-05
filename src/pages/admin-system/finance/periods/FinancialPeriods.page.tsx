import { AdminDateDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { FinancialPeriodItem, FinancialPeriodsQuery } from "@/api/admin/contracts/finance.schema";
import { financeFilterOptions } from "../shared/finance-filter-options";
import { financeStatus } from "../shared/finance-status";
import { financialPeriodsUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
import { PeriodChecksPanel } from "./PeriodChecksPanel";

const columns: readonly AdminTableColumn<FinancialPeriodItem>[] = [
  { id: "from", header: "Từ ngày", cell: (row) => <AdminDateDisplay value={row.fromDate} /> },
  { id: "to", header: "Đến ngày", cell: (row) => <AdminDateDisplay value={row.toDate} /> },
  { id: "state", header: "Trạng thái kỳ", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
];
const loadList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => {
  const state = query.filters.state;
  const result = await financialPeriodsUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(state && state !== "all" ? { state: state as FinancialPeriodsQuery["state"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
  return { rows: result.rows, page: result.page };
};
const loadDetail = async (scope: string, id: string, signal: AbortSignal) => await financialPeriodsUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;

export default function FinancialPeriodsPage({ embedded = false }: { embedded?: boolean }) {
  return <FinanceResourceListPage resourceKey="periods" embedded={embedded} title="Kỳ tài chính" description="Xem thông tin kỳ và kết quả kiểm tra đã ghi nhận." caption="Danh sách kỳ tài chính" columns={columns} loadList={loadList} loadDetail={loadDetail} detailContent={(record, scope) => <PeriodChecksPanel key={String(record.id)} scope={scope} periodId={String(record.id)} periodVersion={Number(record.version)} inputRevision={Number(record.inputRevision)} />} availabilityMessage="Có thể xem kết quả kiểm tra đã ghi nhận. Chức năng chạy kiểm tra và chốt kỳ chưa khả dụng." dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["OPEN", "CHECKING", "READY_TO_CLOSE", "DAILY_CLOSED", "MONTH_LOCKED", "REOPENED"])] }]} />;
}
