import { useEffect, useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { AdminAsyncState } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { payablesUseCase } from "../shared/finance.usecase";
import { financeAuthorizationGeneration, isFinanceAuthorizationGenerationCurrent } from "../shared/finance-intent.model";
import { FinanceDetailView } from "../shared/FinanceDetailView";

export function PayoutBatchPayables({ scope, payableIds }: { scope: string; payableIds: readonly string[] }) {
  const [selectedId, setSelectedId] = useState<string>();
  const [detail, setDetail] = useState<{ key: string; value: Record<string, unknown> }>();
  const [error, setError] = useState<{ key: string; value: AdminApiError }>();
  const [retry, setRetry] = useState(0);
  const generation = financeAuthorizationGeneration();
  const requestKey = `${scope}:${generation}:${selectedId ?? ""}:${retry}`;
  const currentDetail = detail?.key === requestKey ? detail.value : undefined;
  const currentError = error?.key === requestKey ? error.value : undefined;

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    void payablesUseCase.detail(scope, selectedId, controller.signal).then((value) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation) && value.id === selectedId) setDetail({ key: requestKey, value: value as unknown as Record<string, unknown> });
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) setError({ key: requestKey, value: cause instanceof AdminApiError ? cause : new AdminApiError("Không thể tải khoản phải trả.", "network") });
    });
    return () => controller.abort();
  }, [scope, selectedId, generation, retry, requestKey]);

  return <section className="space-y-3 border-t border-[var(--admin-border)] pt-4" aria-labelledby="batch-payables-title">
    <h3 id="batch-payables-title" className="text-sm font-semibold">Khoản phải trả liên quan</h3>
    {payableIds.length ? <ul className="flex flex-wrap gap-2">{payableIds.map((id, index) => <li key={id}><Button size="sm" variant={selectedId === id ? "primary" : "outline"} aria-pressed={selectedId === id} onClick={() => { setSelectedId(id); setRetry(0); }}>Khoản {index + 1}</Button></li>)}</ul> : <p className="text-sm text-[var(--admin-muted)]">Không có khoản liên quan trong thông tin đợt này.</p>}
    {selectedId && (currentError ? <AdminAsyncState kind="error" error={currentError} onRetry={() => setRetry((value) => value + 1)} /> : currentDetail ? <FinanceDetailView value={currentDetail} /> : <AdminAsyncState kind="loading" />)}
  </section>;
}
