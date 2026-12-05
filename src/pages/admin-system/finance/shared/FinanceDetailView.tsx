import { AdminDateDisplay, AdminDateTimeDisplay, AdminMoneyDisplay } from "@/components/admin";
import { financeEnumLabel } from "./finance-filter-options";

const labels: Record<string, string> = {
  id: "Mã hồ sơ", version: "Phiên bản", createdAt: "Ngày tạo", updatedAt: "Cập nhật lần cuối", jobId: "Mã ca", employer: "Nhà tuyển dụng", worker: "Người lao động", subject: "Đối tượng", maker: "Người lập", orderCode: "Mã thanh toán", provider: "Đơn vị thanh toán", providerRef: "Mã tham chiếu", state: "Trạng thái", amount: "Số tiền", occurredAt: "Thời điểm phát sinh", receivedAt: "Thời điểm ghi nhận", reconciliationState: "Trạng thái đối soát", bankAccountMasked: "Tài khoản đã che", bankName: "Ngân hàng", providerEvents: "Lịch sử xử lý", ledgerTransactionIds: "Giao dịch sổ cái liên quan", caseIds: "Hồ sơ hỗ trợ liên quan", freshness: "Độ mới dữ liệu", type: "Loại giao dịch", paymentMethod: "Phương thức", reference: "Mã tham chiếu", transactionId: "Mã giao dịch", accountCode: "Tài khoản sổ cái", direction: "Chiều ghi sổ", sourceType: "Nguồn đề nghị", sourceId: "Mã nguồn", reason: "Lý do", kind: "Loại đề nghị", proposalKind: "Loại đề nghị liên quan", evidenceIds: "Mã bằng chứng", approvalId: "Mã phê duyệt", executionId: "Mã lệnh chuyển tiền", proposalId: "Mã đề nghị", slaDueAt: "Hạn xử lý", outstanding: "Còn phải thu", dueDate: "Ngày đến hạn", paymentId: "Mã thanh toán", expected: "Số tiền theo hệ thống", actual: "Số tiền ghi nhận", variance: "Chênh lệch", ruleVersion: "Phiên bản quy tắc", cutoffAt: "Thời điểm đối soát", caseId: "Mã hồ sơ hỗ trợ", lastInquiryAt: "Lần tra soát gần nhất", attemptCount: "Số lần gửi", failureCode: "Mã lỗi", merchantRequestRef: "Mã yêu cầu phía đối tác", displayName: "Tên hiển thị", phoneMasked: "Điện thoại đã che", emailMasked: "Email đã che", role: "Vai trò", eventType: "Loại sự kiện", actor: "Người thực hiện", computedAt: "Thời điểm tính", sourceWatermark: "Mốc dữ liệu nguồn", partialSources: "Nguồn chưa đầy đủ", metricVersion: "Phiên bản số liệu", legalNameMasked: "Tên pháp lý đã che", bankAccountNameMasked: "Tên tài khoản đã che", bankVerified: "Tài khoản ngân hàng đã xác minh", identityMatchState: "Đối chiếu danh tính", fundsState: "Trạng thái nguồn tiền", eligibleAt: "Thời điểm đủ điều kiện", holdReasons: "Lý do tạm giữ", batchId: "Mã đợt chi trả", localDate: "Ngày địa phương", timezone: "Múi giờ", total: "Tổng số tiền", itemCount: "Số khoản", fromDate: "Từ ngày", toDate: "Đến ngày", snapshotId: "Ảnh chụp kỳ", previousSnapshotId: "Ảnh chụp trước", preparedBy: "Người chuẩn bị", checksPassed: "Kết quả kiểm tra", inputRevision: "Phiên bản dữ liệu đầu vào",
};
const fields: Record<string, readonly string[]> = {
  payment: ["orderCode", "employer", "provider", "providerRef", "amount", "state", "occurredAt", "receivedAt", "reconciliationState", "bankAccountMasked", "providerEvents", "ledgerTransactionIds", "caseIds", "freshness", "createdAt", "updatedAt"],
  transaction: ["type", "subject", "jobId", "amount", "state", "paymentMethod", "reference", "occurredAt", "ledgerEntries", "version", "createdAt", "updatedAt"],
  request: ["id", "kind", "subject", "jobId", "amount", "reason", "state", "proposalId", "executionId", "bankName", "bankAccountMasked", "slaDueAt", "version", "createdAt", "updatedAt"],
  proposal: ["id", "kind", "state", "amount", "reason", "sourceType", "sourceId", "jobId", "maker", "evidenceIds", "approvalId", "executionId", "version", "createdAt", "updatedAt"],
  execution: ["proposalKind", "proposalId", "approvalId", "state", "amount", "providerRef", "merchantRequestRef", "lastInquiryAt", "attemptCount", "failureCode", "ledgerTransactionId", "caseId", "version", "createdAt", "updatedAt"],
  receivable: ["id", "worker", "jobId", "amount", "outstanding", "reason", "dueDate", "state", "caseId", "version", "createdAt", "updatedAt"],
  payable: ["legalNameMasked", "bankAccountNameMasked", "bankAccountMasked", "bankVerified", "identityMatchState", "jobId", "amount", "fundsState", "eligibleAt", "holdReasons", "batchId", "createdAt", "updatedAt"],
  payoutBatch: ["localDate", "timezone", "state", "total", "itemCount", "proposalId", "executionId", "createdAt", "updatedAt"],
  period: ["fromDate", "toDate", "timezone", "state", "snapshotId", "previousSnapshotId", "preparedBy", "createdAt", "updatedAt"],
  reconciliation: ["paymentId", "providerRef", "expected", "actual", "variance", "state", "ruleVersion", "cutoffAt", "caseId", "version", "createdAt", "updatedAt"],
};
const dateFields = new Set(["createdAt", "updatedAt", "occurredAt", "receivedAt", "slaDueAt", "cutoffAt", "computedAt", "lastInquiryAt", "eligibleAt"]);
const dateOnlyFields = new Set(["dueDate", "localDate", "fromDate", "toDate"]);
const enumFields = new Set(["state", "type", "kind", "proposalKind", "sourceType", "decision", "reconciliationState", "role", "direction", "eventType", "freshness", "fundsState", "identityMatchState"]);

function resource(value: Record<string, unknown>) {
  if ("orderCode" in value) return "payment";
  if ("merchantRequestRef" in value) return "execution";
  if ("sourceType" in value && "maker" in value) return "proposal";
  if ("outstanding" in value) return "receivable";
  if ("legalNameMasked" in value) return "payable";
  if ("localDate" in value) return "payoutBatch";
  if ("fromDate" in value && "checksPassed" in value) return "period";
  if ("paymentId" in value && "expected" in value) return "reconciliation";
  if ("ledgerEntries" in value || "paymentMethod" in value) return "transaction";
  if ("subject" in value && "reason" in value) return "request";
  return null;
}

function identityValue(value: Record<string, unknown>) {
  return ["displayName", "phoneMasked", "emailMasked", "role"].filter((key) => value[key] != null).map((key) => `${labels[key]}: ${String(value[key])}`).join(" · ") || "—";
}
function Value({ name, value }: { name: string; value: unknown }) {
  if (value == null || value === "") return <>—</>;
  if (typeof value === "boolean") return <>{name === "checksPassed" || name === "passed" ? value ? "Đạt" : "Chưa đạt" : value ? "Có" : "Không"}</>;
  if (typeof value === "object" && !Array.isArray(value) && "amount" in value && "currency" in value) return <AdminMoneyDisplay value={value} />;
  if (typeof value === "string" && dateFields.has(name)) return <AdminDateTimeDisplay value={value} />;
  if (typeof value === "string" && dateOnlyFields.has(name)) return <AdminDateDisplay value={value} />;
  if (typeof value === "string" && enumFields.has(name)) return <>{financeEnumLabel(value)}</>;
  if (Array.isArray(value)) return value.length ? <ul className="list-inside list-disc">{value.map((item, index) => <li key={index}>{typeof item === "string" ? item : item && typeof item === "object" && !Array.isArray(item) ? <EventValue value={item as Record<string, unknown>} /> : "—"}</li>)}</ul> : <>—</>;
  if (typeof value === "object" && !Array.isArray(value)) return name === "employer" || name === "worker" || name === "subject" || name === "maker" ? <>{identityValue(value as Record<string, unknown>)}</> : name === "freshness" ? <FreshnessValue value={value as Record<string, unknown>} /> : <>—</>;
  return <>{String(value)}</>;
}
function EventValue({ value }: { value: Record<string, unknown> }) {
  const type = typeof value.eventType === "string" ? financeEnumLabel(value.eventType) : "Sự kiện";
  const time = typeof value.occurredAt === "string" ? value.occurredAt : "";
  return <span>{type}{time ? ` · ${time}` : ""}</span>;
}
function FreshnessValue({ value }: { value: Record<string, unknown> }) {
  return <span>{["freshness", "computedAt", "sourceWatermark"].filter((key) => value[key] != null).map((key) => `${labels[key]}: ${String(value[key])}`).join(" · ") || "—"}</span>;
}

export function FinanceDetailView({ value }: { value: Record<string, unknown> }) {
  const type = resource(value);
  const allowed = type ? fields[type] : [];
  return <dl className="grid gap-3 sm:grid-cols-2">{allowed.filter((name) => name in value).map((name) => <div key={name} className="min-w-0 border-b border-[var(--admin-border)] pb-2"><dt className="text-xs text-[var(--admin-muted)]">{labels[name] ?? "Thông tin"}</dt><dd className="break-words text-sm"><Value name={name} value={value[name]} /></dd></div>)}</dl>;
}
