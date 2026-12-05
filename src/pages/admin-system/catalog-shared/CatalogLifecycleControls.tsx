import { useEffect, useRef, useState } from "react";
import { AdminApiError } from "@/api/admin/adminApiClient";
import { impactPreviewInput, versionCommandInput } from "@/api/admin/contracts/catalog.schema";
import { AdminConfirmDialog } from "@/components/admin/AdminDialog";
import { AdminFormField } from "@/components/admin/AdminFormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import type { ImpactPreviewRecord } from "./catalog.types";
import { catalogActivationBlocker } from "./catalog-preview";
import { catalogBusinessDateLabel, catalogBusinessDateTime } from "./catalog-date";
import { captureCatalogAuthorization, isCatalogAuthorizationCurrent } from "./catalog-access";
import { markCatalogIntentUnresolved, prepareCatalogIntent, resolveCatalogIntent, type CatalogIntent } from "./catalog-intents";

type Action = "ACTIVATE" | "DEACTIVATE" | "ARCHIVE" | "RESTORE";
type CurrentVersion = { aggregateResourceId: string; targetResourceId: string; targetVersionId: string; targetVersion: number; aggregateVersion: number; targetState: string };
const currentTimestamp = () => Date.now();
export function CatalogLifecycleControls({ resourceType, resourceId, resourceName, versionId, version, targetVersion, state, preview, command, loadCurrent, onApplied, onConflict, activationBlockReason }: {
  resourceType: "services" | "priority-tiers" | "cancellation-policies";
  resourceId: string;
  resourceName: string;
  versionId: string; version: number; targetVersion: number; state: string;
  preview: (body: { versionId: string; effectiveAt: string; reason: string }, key: string, signal: AbortSignal) => Promise<ImpactPreviewRecord>;
  command: (body: { expectedVersion: number; reason: string; versionId: string; action: Action; effectiveAt?: string; impactPreviewId?: string }, key: string, targetVersion: number) => Promise<{ status: "APPLIED"; resultVersion: number }>;
  loadCurrent: (signal: AbortSignal) => Promise<CurrentVersion>;
  onApplied: () => void;
  onConflict: () => void;
  activationBlockReason?: string;
}) {
  const status = useAuthStore((s) => s.status); const user = useAuthStore((s) => s.user); const hasCapability = useAuthStore((s) => s.hasCapability);
  const canManage = isCurrentAuthorization(status, user) && hasCapability("catalog_pricing_priority.manage");
  const normalizedState = state.toLowerCase();
  const available: Action[] = normalizedState === "draft" || normalizedState === "scheduled" ? ["ACTIVATE", "ARCHIVE"] : normalizedState === "active" ? ["DEACTIVATE"] : normalizedState === "inactive" ? ["ACTIVATE", "ARCHIVE"] : normalizedState === "archived" ? ["RESTORE"] : [];
  const initialAction = available[0] ?? "ARCHIVE";
  const [action, setAction] = useState<Action>(initialAction);
  const [reason, setReason] = useState(""); const [effectiveAt, setEffectiveAt] = useState("");
  const [impact, setImpact] = useState<ImpactPreviewRecord | null>(null); const [previewIntent, setPreviewIntent] = useState<CatalogIntent | null>(null);
  const [commandIntent, setCommandIntent] = useState<CatalogIntent | null>(null); const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState<ReturnType<typeof versionCommandInput.parse> | null>(null);
  const [error, setError] = useState<AdminApiError | null>(null); const [confirmOpen, setConfirmOpen] = useState(false); const [dispatchStarted, setDispatchStarted] = useState(false);
  const [now, setNow] = useState(0);
  const previewLock = useRef(false); const commandLock = useRef(false); const previewRequest = useRef<AbortController | null>(null); const commandRequest = useRef<AbortController | null>(null); const mounted = useRef(false); const confirmationRef = useRef<typeof confirmation>(null); const dispatchStartedRef = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; previewRequest.current?.abort(); if (!dispatchStartedRef.current) commandRequest.current?.abort(); }; }, []);
  useEffect(() => { if (!impact) return; const timer = window.setTimeout(() => setNow(currentTimestamp()), Math.max(0, Date.parse(impact.expiresAt) - currentTimestamp())); return () => window.clearTimeout(timer); }, [impact]);

  const clearPreview = () => { previewRequest.current?.abort(); previewRequest.current = null; setImpact(null); setPreviewIntent(null); };
  const runPreview = async () => {
    if (!canManage || !effectiveAt || !reason.trim() || pending || previewLock.current || !available.includes("ACTIVATE")) return;
    const authorization = captureCatalogAuthorization("catalog_pricing_priority.manage"); if (!authorization) return;
    const body = impactPreviewInput.parse({ versionId, effectiveAt: catalogBusinessDateTime(effectiveAt), reason: reason.trim() });
    const reservation = prepareCatalogIntent({ group: `${resourceType}:${resourceId}:preview:${versionId}`, resourceType, resourceId, operation: "impact-preview", versionId, expectedVersion: version, payload: body });
    if (!reservation?.created) { setError(new AdminApiError("Bản xem trước trước đó chưa xác định kết quả; không gửi yêu cầu mới.", "network")); return; }
    previewLock.current = true; const controller = new AbortController(); previewRequest.current = controller; setPreviewIntent(reservation.intent); setPending(true); setError(null);
    try {
      const result = await preview(body, reservation.intent.key, controller.signal);
      if (!isCatalogAuthorizationCurrent(authorization)) return;
      if (controller.signal.aborted) { markCatalogIntentUnresolved(reservation.intent); return; }
      if (result.resourceId !== resourceId || result.versionId !== versionId || result.resourceVersion !== version || Date.parse(result.effectiveAt) !== Date.parse(body.effectiveAt)) throw new AdminApiError("Bản xem trước không khớp tài nguyên, phiên bản hoặc thời điểm đã chọn.", "invalid-response");
      resolveCatalogIntent(reservation.intent); if (!mounted.current) return; setImpact(result); setNow(currentTimestamp()); setPreviewIntent(null);
      if (result.warnings.some((warning) => /không thể ACTIVATE|nằm trong quá khứ|conflict|xung đột/i.test(warning))) setError(new AdminApiError("Bản xem trước ghi nhận điều kiện không cho phép kích hoạt.", "conflict"));
    } catch (cause) {
      markCatalogIntentUnresolved(reservation.intent);
      if (!controller.signal.aborted && mounted.current && isCatalogAuthorizationCurrent(authorization)) setError(cause instanceof AdminApiError ? cause : new AdminApiError("Chưa xác định được kết quả xem trước.", "network"));
    } finally { if (previewRequest.current === controller) previewRequest.current = null; previewLock.current = false; if (mounted.current && isCatalogAuthorizationCurrent(authorization)) setPending(false); }
  };

  const openConfirmation = () => {
    if (!canManage || !available.includes(action) || pending || action === "ACTIVATE" && (activationBlockReason || !impact || Date.parse(impact.expiresAt) <= currentTimestamp()) || !reason.trim()) return;
    try {
      const body = versionCommandInput.parse({ expectedVersion: version, reason: reason.trim(), versionId, action, ...(action === "ACTIVATE" ? { effectiveAt: catalogBusinessDateTime(effectiveAt), impactPreviewId: impact!.id } : {}) });
      const frozen = Object.freeze(body); confirmationRef.current = frozen; setConfirmation(frozen); setConfirmOpen(true);
    } catch (cause) { setError(cause instanceof AdminApiError ? cause : new AdminApiError("Kiểm tra thao tác và thời điểm hiệu lực.", "validation")); }
  };
  const submit = async () => {
    if (!canManage || !confirmation || confirmationRef.current !== confirmation || !available.includes(confirmation.action) || pending || commandLock.current || confirmation.versionId !== versionId || confirmation.expectedVersion !== version || confirmation.action !== action || confirmation.reason !== reason.trim() || confirmation.action === "ACTIVATE" && (catalogActivationBlocker({ preview: impact, resourceId, versionId, aggregateVersion: version, effectiveAt: catalogBusinessDateTime(effectiveAt), now: currentTimestamp(), authorizationCurrent: canManage && Boolean(captureCatalogAuthorization("catalog_pricing_priority.manage")), policyBlockReason: activationBlockReason }))) return;
    const authorization = captureCatalogAuthorization("catalog_pricing_priority.manage"); if (!authorization) return;
    const body = confirmation;
    const reservation = prepareCatalogIntent({ group: `${resourceType}:${resourceId}:write`, resourceType, resourceId, operation: `lifecycle:${action}`, versionId, expectedVersion: version, payload: body });
    if (!reservation?.created) { setError(new AdminApiError("Thao tác trước đó trên tài nguyên này chưa được đối chiếu; không gửi lệnh mới.", "network")); return; }
    commandLock.current = true; setCommandIntent(reservation.intent); setPending(true); setError(null);
    let dispatchStarted = false; dispatchStartedRef.current = false; const controller = new AbortController(); commandRequest.current = controller;
    try {
      const current = await loadCurrent(controller.signal);
      const latestAuth = useAuthStore.getState();
      const authValid = isCurrentAuthorization(latestAuth.status, latestAuth.user) && latestAuth.hasCapability("catalog_pricing_priority.manage") && isCatalogAuthorizationCurrent(authorization);
      if (controller.signal.aborted || !mounted.current || confirmationRef.current !== confirmation || !authValid || current.aggregateResourceId !== resourceId || current.targetResourceId !== resourceId || current.targetVersionId !== versionId || current.targetVersion !== targetVersion || current.aggregateVersion !== confirmation.expectedVersion || current.targetState.toLowerCase() !== normalizedState || !available.includes(confirmation.action) || confirmation.action === "ACTIVATE" && catalogActivationBlocker({ preview: impact, resourceId, versionId, aggregateVersion: current.aggregateVersion, effectiveAt: catalogBusinessDateTime(effectiveAt), now: currentTimestamp(), authorizationCurrent: authValid, policyBlockReason: activationBlockReason })) throw new AdminApiError("Dữ liệu hoặc quyền đã thay đổi. Tải lại chi tiết trước khi tiếp tục.", "conflict");
      dispatchStarted = true; dispatchStartedRef.current = true; setDispatchStarted(true);
      const receipt = await command(body, reservation.intent.key, targetVersion);
      if (!isCatalogAuthorizationCurrent(authorization)) return;
      if (receipt.status !== "APPLIED") throw new AdminApiError("Backend chưa xác nhận lệnh đã được áp dụng.", "invalid-response");
      resolveCatalogIntent(reservation.intent); if (!mounted.current) return; setCommandIntent(null); confirmationRef.current = null; setConfirmation(null); setConfirmOpen(false); clearPreview(); onApplied();
    } catch (cause) {
      if (dispatchStarted) markCatalogIntentUnresolved(reservation.intent); else { resolveCatalogIntent(reservation.intent); if (mounted.current) { setCommandIntent(null); confirmationRef.current = null; setConfirmation(null); setConfirmOpen(false); if (cause instanceof AdminApiError && cause.kind === "conflict") onConflict(); } }
      if (!controller.signal.aborted && mounted.current && isCatalogAuthorizationCurrent(authorization)) setError(cause instanceof AdminApiError ? cause : new AdminApiError("Chưa xác định được kết quả. Giữ nguyên thao tác và không gửi lệnh mới.", "network"));
    } finally { commandRequest.current = null; dispatchStartedRef.current = false; setDispatchStarted(false); commandLock.current = false; if (mounted.current && isCatalogAuthorizationCurrent(authorization)) setPending(false); }
  };

  if (!available.length) return null;
  const expired = Boolean(impact && now > 0 && Date.parse(impact.expiresAt) <= now);
  const impactBlocked = Boolean(impact?.warnings.some((warning) => /không thể ACTIVATE|nằm trong quá khứ|conflict|xung đột/i.test(warning)));
  const activationBlocker = catalogActivationBlocker({ preview: impact, resourceId, versionId, aggregateVersion: version, effectiveAt: effectiveAt ? catalogBusinessDateTime(effectiveAt) : "", now, authorizationCurrent: canManage, policyBlockReason: activationBlockReason });
  return <section className="space-y-3 border-t border-[var(--admin-border)] pt-4">
    <h3 className="font-semibold">Vòng đời phiên bản</h3>
    {activationBlockReason && <p className="rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-3 text-sm text-[var(--admin-warning)]">{activationBlockReason}</p>}
    {!canManage && <p role="status">Quyền quản lý đã thay đổi; hãy tải lại trang.</p>}
    <label className="grid max-w-sm gap-1 text-sm font-medium">Thao tác<select className="h-10 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3" value={action} onChange={(event) => { setAction(event.target.value as Action); clearPreview(); setConfirmation(null); setConfirmOpen(false); setError(null); }} disabled={pending || Boolean(commandIntent)}>{available.map((item) => <option key={item} value={item}>{({ACTIVATE:"Kích hoạt",DEACTIVATE:"Ngừng hiệu lực",ARCHIVE:"Lưu trữ",RESTORE:"Khôi phục thành bản nháp"})[item]}</option>)}</select></label>
    <AdminFormField label="Lý do" required renderControl={(props) => <Input {...props} value={reason} onChange={(event) => { setReason(event.target.value); clearPreview(); setConfirmation(null); setConfirmOpen(false); setError(null); }} maxLength={1000} disabled={pending || Boolean(commandIntent)} />} />
    {action === "ACTIVATE" && <AdminFormField label="Thời điểm hiệu lực" required renderControl={(props) => <Input {...props} type="datetime-local" value={effectiveAt} onChange={(event) => { setEffectiveAt(event.target.value); clearPreview(); setConfirmation(null); setConfirmOpen(false); setError(null); }} disabled={pending || Boolean(commandIntent)} />} />}
    {impact && <div className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 text-sm"><strong>Xem trước tác động</strong><p>Phiên bản {impact.resourceVersion} · Số ca tương lai bị ảnh hưởng: {impact.affectedFutureCount ?? "Chưa xác định"}</p><p>Hạn dùng: {catalogBusinessDateLabel(impact.expiresAt)}</p>{impact.warnings.map((warning) => <p key={warning} className="text-[var(--admin-warning)]">{warning}</p>)}</div>}
    {error && <p role="alert" className="text-sm text-[var(--admin-danger-foreground)]">{error.message}</p>}
    {action === "ACTIVATE" && !impact || expired ? <Button variant="outline" onClick={() => void runPreview()} disabled={pending || !canManage || !reason.trim() || !effectiveAt || Boolean(previewIntent)} aria-busy={pending}>{expired ? "Xem trước lại" : "Xem trước tác động"}</Button> : <Button variant="outline" onClick={openConfirmation} disabled={pending || !canManage || !reason.trim() || action === "ACTIVATE" && (Boolean(activationBlocker) || impactBlocked)}>Tiếp tục</Button>}
    <AdminConfirmDialog open={confirmOpen} onOpenChange={(open) => { setConfirmOpen(open); if (!open && pending && !dispatchStartedRef.current) { commandRequest.current?.abort(); if (commandIntent) resolveCatalogIntent(commandIntent); setCommandIntent(null); commandLock.current = false; setPending(false); } if (!open && !dispatchStartedRef.current) { confirmationRef.current = null; setConfirmation(null); } }} title="Xác nhận thay đổi phiên bản" description={confirmation ? "Thao tác: " + ({ACTIVATE:"Kích hoạt",DEACTIVATE:"Ngừng hiệu lực",ARCHIVE:"Lưu trữ",RESTORE:"Khôi phục thành bản nháp"}[confirmation.action]) + " · " + resourceName + " · phiên bản v" + confirmation.expectedVersion + " · Lý do: " + confirmation.reason + (confirmation.effectiveAt ? " · Hiệu lực: " + catalogBusinessDateLabel(confirmation.effectiveAt) : "") : ""} confirmLabel="Xác nhận" pending={pending} dismissibleWhilePending={!dispatchStarted} errorMessage={error?.message} onConfirm={() => void submit()} />
  </section>;
}
