import type { CaseDetail } from "@/api/admin/contracts/case-management.schema";

export function CaseFindings({ detail }: { detail: CaseDetail }) {
  return <section className="space-y-3"><h2 className="font-semibold">Kết quả giải quyết</h2>{detail.findings.length ? detail.findings.map((finding) => <article key={finding.id} className="rounded-md border border-[var(--admin-border)] p-3"><p className="text-sm">{finding.description}</p><p className="mt-2 text-xs text-[var(--admin-muted)]">{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(finding.createdAt))} · {finding.evidenceIds.length} bằng chứng</p></article>) : <p className="text-sm text-[var(--admin-muted)]">Chưa có kết quả giải quyết.</p>}<p className="text-xs text-[var(--admin-warning)]">Thêm kết quả cần bằng chứng đã tải lên và xác minh.</p></section>;
}
