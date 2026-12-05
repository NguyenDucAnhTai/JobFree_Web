import { useState } from "react";
import type { ReactNode } from "react";
import { AdminDateTimeDisplay, AdminMoneyDisplay, AdminStatusBadge } from "@/components/admin";
import type { AdminTableColumn } from "@/components/admin";
import type { FinanceRequestItem, FinanceRequestsQuery, ProposalItem, ProposalsQuery } from "@/api/admin/contracts/finance.schema";
import { Button } from "@/components/ui/button";
import { financeRequestsUseCase, proposalsUseCase } from "../shared/finance.usecase";
import { FinanceResourceListPage } from "../shared/FinanceResourceList.page";
import type { FinanceListRequest } from "../shared/FinanceResourceList.page";
import { financeStatus } from "../shared/finance-status";
import { financeEnumLabel, financeFilterOptions } from "../shared/finance-filter-options";
import { useAuthStore } from "@/stores";
const requestColumns: readonly AdminTableColumn<FinanceRequestItem>[] = [
  { id: "id", header: "Mã yêu cầu", cell: (row) => <span className="font-mono text-xs">{row.id}</span> },
  { id: "subject", header: "Đối tượng", cell: (row) => row.subject.displayName },
  { id: "amount", header: "Số tiền yêu cầu", align: "end", cell: (row) => <AdminMoneyDisplay value={row.amount} /> },
  { id: "reason", header: "Lý do", cell: (row) => <span className="line-clamp-2 max-w-sm">{row.reason}</span> },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
  { id: "date", header: "Ngày gửi", cell: (row) => <AdminDateTimeDisplay value={row.createdAt} /> },
];
const proposalColumns: readonly AdminTableColumn<ProposalItem>[] = [
  { id: "id", header: "Mã đề nghị", cell: (row) => <span className="font-mono text-xs">{row.id}</span> },
  { id: "kind", header: "Loại", cell: (row) => financeEnumLabel(row.kind) },
  { id: "maker", header: "Người lập", cell: (row) => row.maker.displayName },
  { id: "amount", header: "Số tiền", align: "end", cell: (row) => <AdminMoneyDisplay value={row.amount} /> },
  { id: "state", header: "Trạng thái", cell: (row) => <AdminStatusBadge {...financeStatus(row.state)} /> },
  { id: "date", header: "Cập nhật", cell: (row) => <AdminDateTimeDisplay value={row.updatedAt} /> },
];
const requestsList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => await financeRequestsUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(query.filters.state && query.filters.state !== "all" ? { state: query.filters.state as FinanceRequestsQuery["state"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
const requestsDetail = async (scope: string, id: string, signal: AbortSignal) => await financeRequestsUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;
const proposalsList = async (scope: string, query: FinanceListRequest, signal: AbortSignal) => await proposalsUseCase.list(scope, { page: query.page, pageSize: 20, sort: "-createdAt,id", ...(query.search ? { search: query.search } : {}), ...(query.filters.state && query.filters.state !== "all" ? { state: query.filters.state as ProposalsQuery["state"] } : {}), ...(query.filters.kind && query.filters.kind !== "all" ? { kind: query.filters.kind as ProposalsQuery["kind"] } : {}), ...(query.from ? { from: query.from } : {}), ...(query.to ? { to: query.to } : {}) }, signal);
const proposalsDetail = async (scope: string, id: string, signal: AbortSignal) => await proposalsUseCase.detail(scope, id, signal) as unknown as Record<string, unknown>;
export default function FinanceRequestsPage({ embedded = false }: { embedded?: boolean }) {
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const canReadRequests = hasCapability("refund.execute");
  const canReadProposals = canReadRequests || hasCapability("payout.execute");
  const [proposals, setProposals] = useState(!canReadRequests && canReadProposals);
  const showProposals = !canReadRequests || proposals;
  const tabs: ReactNode = <div role="group" aria-label="Loại hồ sơ" className="flex flex-wrap gap-2">
    {canReadRequests && <Button variant={!showProposals ? "primary" : "outline"} aria-pressed={!showProposals} onClick={() => setProposals(false)}>Yêu cầu hoàn tiền</Button>}
    {canReadProposals && <Button variant={showProposals ? "primary" : "outline"} aria-pressed={showProposals} onClick={() => setProposals(true)}>Đề nghị tài chính</Button>}
  </div>;
  return showProposals
    ? <FinanceResourceListPage key="proposals" resourceKey="proposals" embedded={embedded} title="Đề nghị tài chính" description="Xem đề nghị, người lập và bước kiểm tra độc lập." caption="Danh sách đề nghị tài chính" columns={proposalColumns} loadList={proposalsList} loadDetail={proposalsDetail} commandActions headerActions={tabs} dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["DRAFT", "PROPOSED", "PENDING_REVIEW", "NEEDS_EVIDENCE", "APPROVED", "REJECTED", "EXPIRED", "CANCELLED"])] }, { key: "kind", label: "Loại đề nghị", options: [{ value: "all", label: "Mọi loại" }, ...financeFilterOptions(["REFUND", "ADJUSTMENT", "PAYOUT_EXCEPTION", "PAYOUT_BATCH"])] }]} />
    : <FinanceResourceListPage key="finance-requests" resourceKey="finance-requests" embedded={embedded} title="Yêu cầu hoàn tiền" description="Xem yêu cầu và tạo đề nghị theo đúng quy trình tài chính." caption="Danh sách yêu cầu tài chính" columns={requestColumns} loadList={requestsList} loadDetail={requestsDetail} commandActions headerActions={tabs} dateRange filters={[{ key: "state", label: "Trạng thái", options: [{ value: "all", label: "Mọi trạng thái" }, ...financeFilterOptions(["REQUESTED", "PROPOSED", "APPROVED", "PROCESSING", "SUCCEEDED", "REJECTED", "FAILED", "UNKNOWN"])] }]} />;
}
