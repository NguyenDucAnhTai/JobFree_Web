import { lazy, Suspense, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { AdminAsyncState, AdminPage, AdminPageContent, AdminPageHeader } from "@/components/admin";
import { Button } from "@/components/ui/button";
import { isCurrentAuthorization, useAuthStore } from "@/stores";

const PriorityTiersPage = lazy(() => import("./priority-tiers/PriorityTiers.page"));
const CancellationPoliciesPage = lazy(() => import("./cancellation-policies/CancellationPolicies.page"));
const tabs = [
  { id: "priority-tiers", label: "Mức ưu tiên" },
  { id: "cancellation-policies", label: "Chính sách hủy" },
] as const;

export default function BusinessPoliciesPage() {
  const [params, setParams] = useSearchParams();
  const authStatus = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const authorized = isCurrentAuthorization(authStatus, user) && (hasCapability("catalog_pricing_priority.manage") || hasCapability("operations.dashboard.read"));
  const tab = params.get("tab");
  const active = useMemo<(typeof tabs)[number]["id"]>(() =>
    tabs.some((item) => item.id === tab) ? (tab as (typeof tabs)[number]["id"]) : tabs[0].id,
  [tab]);
  useEffect(() => {
    if (authorized && tab !== active) {
      const next = new URLSearchParams(params);
      next.set("tab", active);
      setParams(next, { replace: true });
    }
  }, [active, authorized, params, setParams, tab]);
  if (!authorized) return <AdminPage><AdminPageContent><AdminAsyncState kind="forbidden" /></AdminPageContent></AdminPage>;
  return <AdminPage><AdminPageContent>
    <AdminPageHeader title="Chính sách nghiệp vụ" description="Quản lý các cấu hình vận hành có phiên bản và thời điểm hiệu lực." />
    <nav aria-label="Nhóm chính sách nghiệp vụ" className="flex gap-2 overflow-x-auto border-b border-[var(--admin-border)]">
      {tabs.map((item) => <Button key={item.id} variant={active === item.id ? "secondary" : "ghost"} aria-current={active === item.id ? "page" : undefined} onClick={() => { const next = new URLSearchParams(params); next.set("tab", item.id); setParams(next); }}>{item.label}</Button>)}
    </nav>
    <Suspense fallback={<AdminAsyncState kind="loading" />}>
      {active === "priority-tiers" ? <PriorityTiersPage /> : <CancellationPoliciesPage />}
    </Suspense>
  </AdminPageContent></AdminPage>;
}
