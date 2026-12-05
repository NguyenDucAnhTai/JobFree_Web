import { useEffect, useState } from "react";
import type { PeriodChecks } from "@/api/admin/contracts/finance.schema";
import { AdminAsyncState, AdminDateTimeDisplay, AdminStatusBadge } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { financeAuthorizationGeneration, isFinanceAuthorizationGenerationCurrent } from "../shared/finance-intent.model";
import { financialPeriodsUseCase } from "../shared/finance.usecase";
import { financeEnumLabel } from "../shared/finance-filter-options";
import { financeStatus } from "../shared/finance-status";

type FreshnessState = "fresh" | "stale" | "unknown";
function resultFreshness(result: PeriodChecks, periodRevision: number): FreshnessState {
  if (result.inputRevision !== periodRevision) return "stale";
  if (result.state !== "SUCCEEDED") return "unknown";
  if (result.freshness.freshness === "FRESH") return "fresh";
  if (result.freshness.freshness === "STALE") return "stale";
  return "unknown";
}

export function PeriodChecksPanel({ scope, periodId, periodVersion, inputRevision }: { scope: string; periodId: string; periodVersion: number; inputRevision: number }) {
  const [reload, setReload] = useState(0);
  const [latestResult, setLatestResult] = useState<{ key: string; value: PeriodChecks }>();
  const [latestFailure, setLatestFailure] = useState<{ key: string; value: AdminApiError }>();
  const [runResult, setRunResult] = useState<{ key: string; value: PeriodChecks }>();
  const [runFailure, setRunFailure] = useState<{ key: string; value: AdminApiError }>();
  const [runReload, setRunReload] = useState(0);
  const generation = financeAuthorizationGeneration();
  const latestKey = `${scope}:${generation}:${periodId}:${periodVersion}:${inputRevision}:${reload}`;
  const latest = latestResult?.key === latestKey ? latestResult.value : undefined;
  const latestError = latestFailure?.key === latestKey ? latestFailure.value : undefined;
  const runKey = `${scope}:${generation}:${periodId}:${latest?.id ?? ""}:${inputRevision}:${runReload}`;
  const run = runResult?.key === runKey ? runResult.value : undefined;
  const runError = runFailure?.key === runKey ? runFailure.value : undefined;
  const freshness = latest ? resultFreshness(latest, inputRevision) : "unknown";

  useEffect(() => {
    const controller = new AbortController();
    void financialPeriodsUseCase.checks(scope, periodId, controller.signal).then((value) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation) && value.periodId === periodId) setLatestResult({ key: latestKey, value });
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) setLatestFailure({ key: latestKey, value: cause instanceof AdminApiError ? cause : new AdminApiError("Không thể tải kết quả kiểm tra kỳ.", "network") });
    });
    return () => controller.abort();
  }, [scope, periodId, periodVersion, inputRevision, generation, reload, latestKey]);

  useEffect(() => {
    if (!latest || !runReload || resultFreshness(latest, inputRevision) === "stale") return;
    const controller = new AbortController();
    void financialPeriodsUseCase.checkRun(scope, periodId, latest.id, controller.signal).then((value) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) {
        if (value.periodId === periodId && value.id === latest.id && value.inputRevision === inputRevision) setRunResult({ key: runKey, value });
        else setRunFailure({ key: runKey, value: new AdminApiError("Chi tiết lần kiểm tra không khớp kỳ hoặc phiên bản dữ liệu hiện tại.", "invalid-response") });
      }
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted && isFinanceAuthorizationGenerationCurrent(scope, generation)) setRunFailure({ key: runKey, value: cause instanceof AdminApiError ? cause : new AdminApiError("Không thể tải chi tiết lần kiểm tra.", "network") });
    });
    return () => controller.abort();
  }, [scope, periodId, latest, generation, runReload, inputRevision, runKey]);

  function refreshLatest() {
    setRunReload(0); setReload((value) => value + 1);
  }

  return <section className="space-y-3 border-t border-[var(--admin-border)] pt-4" aria-labelledby="period-checks-title">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 id="period-checks-title" className="text-sm font-semibold">Kết quả kiểm tra kỳ</h3><Button variant="outline" size="sm" onClick={refreshLatest}>Tải lại</Button></div>
    {latestError?.kind === "not-found" ? <div role="status" className="space-y-2 py-4 text-sm"><p className="font-medium">Chưa thể xác nhận kết quả kiểm tra cho kỳ này.</p><Button variant="outline" size="sm" onClick={refreshLatest}>Kiểm tra lại</Button></div> : latestError ? <AdminAsyncState kind="error" error={latestError} onRetry={refreshLatest} /> : !latest ? <AdminAsyncState kind="loading" /> : <div className="space-y-3 rounded-md border border-[var(--admin-border)] p-3">
      <div className="flex flex-wrap items-center gap-3"><AdminStatusBadge {...financeStatus(latest.state)} />{latest.computedAt && <><span className="text-sm text-[var(--admin-muted)]">Được tính lúc</span><AdminDateTimeDisplay value={latest.computedAt} /></>}</div>
      {freshness === "stale" ? <p role="status" className="text-sm text-amber-700">Kết quả không còn khớp với phiên bản dữ liệu của kỳ hiện tại.</p> : freshness === "unknown" ? <p role="status" className="text-sm text-amber-700">Chưa xác định được kết quả này còn phù hợp với dữ liệu hiện tại hay không.</p> : <p role="status" className="text-sm text-green-700">Kết quả đã hoàn tất và khớp với phiên bản dữ liệu hiện tại.</p>}
      {latest.periodVersion !== periodVersion && <p className="text-xs text-[var(--admin-muted)]">Kết quả được tính trên phiên bản kỳ khác; phiên bản này không tự xác định độ mới.</p>}
      {latest.checks.length ? <ul className="divide-y divide-[var(--admin-border)]">{latest.checks.map((check) => <li key={check.code} className="flex flex-wrap items-start justify-between gap-2 py-2 text-sm"><span><span className="font-medium">{check.description || "Nội dung kiểm tra"}</span><span className="ml-2 text-xs text-[var(--admin-muted)]">Mã: {check.code}</span></span><span>{check.passed ? "Đạt" : `Chưa đạt · ${check.blockingCount} mục chặn`}</span></li>)}</ul> : <p className="text-sm text-[var(--admin-muted)]">Không có nội dung kiểm tra trong kết quả này.</p>}
      {latest.state === "RUNNING" || latest.state === "QUEUED" ? <p className="text-sm text-[var(--admin-muted)]">Lần kiểm tra đang chờ hoặc đang xử lý.</p> : null}
      {latest.state === "FAILED" ? <p className="text-sm text-red-700">Lần kiểm tra không hoàn tất thành công.</p> : null}
      {freshness !== "stale" && <Button variant="outline" size="sm" onClick={() => setRunReload((value) => value + 1)}>Mở chi tiết lần kiểm tra</Button>}
      {runError && <AdminAsyncState kind="error" error={runError} onRetry={() => setRunReload((value) => value + 1)} />}
      {runReload > 0 && !run && !runError && <AdminAsyncState kind="loading" />}
      {run && <div className="space-y-2 border-t border-[var(--admin-border)] pt-3" aria-live="polite"><p className="text-sm font-medium">Chi tiết lần kiểm tra · {financeEnumLabel(run.state)}{run.completedAt ? <> · hoàn tất <AdminDateTimeDisplay value={run.completedAt} /></> : ""}</p>{run.checks.map((check) => <p key={check.code} className="text-sm"><span>{check.description || "Nội dung kiểm tra"}</span> <span className="text-xs text-[var(--admin-muted)]">({check.code})</span> · {check.passed ? "Đạt" : `Chưa đạt (${check.blockingCount} mục chặn)`}</p>)}</div>}
    </div>}
  </section>;
}
