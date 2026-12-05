import { lazy, Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { AdminAsyncState, AdminPage, AdminPageContent, AdminPageHeader } from "@/components/admin";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { getAdminTabNavigationIndex } from "@/components/admin/admin-tabs";

const groups = [
  { label: "Giao dịch", tabs: [
    { value: "payments", label: "Thanh toán", capabilities: ["payment.reconcile"], Page: lazy(() => import("./payments/Payments.page")) },
    { value: "transactions", label: "Giao dịch", capabilities: ["payment.reconcile"], Page: lazy(() => import("./transactions/Transactions.page")) },
    { value: "receivables", label: "Công nợ", capabilities: ["cash_receivable.reconcile"], Page: lazy(() => import("./receivables/Receivables.page")) },
  ] },
  { label: "Xử lý chi trả", tabs: [
    { value: "requests", label: "Yêu cầu & đề nghị", capabilities: ["refund.execute", "payout.execute"], Page: lazy(() => import("./finance-requests/FinanceRequests.page")) },
    { value: "executions", label: "Chuyển tiền", capabilities: ["refund.execute", "payout.execute"], Page: lazy(() => import("./executions/Executions.page")) },
    { value: "payables", label: "Khoản phải trả", capabilities: ["payout.execute"], Page: lazy(() => import("./payables/Payables.page")) },
    { value: "payout-batches", label: "Đợt chi trả", capabilities: ["payout.execute"], Page: lazy(() => import("./payout-batches/PayoutBatches.page")) },
  ] },
  { label: "Kiểm soát tài chính", tabs: [
    { value: "reconciliation", label: "Đối soát", capabilities: ["payment.reconcile"], Page: lazy(() => import("./reconciliation/Reconciliation.page")) },
    { value: "periods", label: "Kỳ tài chính", capabilities: ["payment.reconcile", "settlement.deterministic.execute"], Page: lazy(() => import("./periods/FinancialPeriods.page")) },
  ] },
] as const;

export default function FinancePage() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const hasCapability = useAuthStore((state) => state.hasCapability);
  const authorized = isCurrentAuthorization(status, user);
  const availableGroups = authorized ? groups.map((group) => ({ ...group, tabs: group.tabs.filter((tab) => tab.capabilities.some(hasCapability)) })).filter((group) => group.tabs.length > 0) : [];
  const availableTabs = availableGroups.flatMap((group) => group.tabs);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeIndex = availableTabs.findIndex((tab) => tab.value === requestedTab);
  const safeIndex = activeIndex >= 0 ? activeIndex : availableTabs.length ? 0 : -1;
  const activeTab = safeIndex >= 0 ? availableTabs[safeIndex] : undefined;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!activeTab || requestedTab === activeTab.value) return;
    const next = new URLSearchParams(searchParams);
    next.set("tab", activeTab.value);
    setSearchParams(next, { replace: true });
  }, [activeTab, requestedTab, searchParams, setSearchParams]);

  function selectTab(value: string) {
    const next = new URLSearchParams(searchParams);
    next.set("tab", value);
    setSearchParams(next);
  }

  return <AdminPage><AdminPageContent>
    <AdminPageHeader title="Quản lý tài chính" description="Theo dõi thanh toán, giao dịch và các quy trình tài chính theo quyền được cấp." />
    {activeTab ? <>
      <div role="tablist" aria-label="Nghiệp vụ tài chính" className="mb-5 space-y-3 overflow-x-auto border-b border-[var(--admin-border)] pb-3" onKeyDown={(event) => {
        const nextIndex = getAdminTabNavigationIndex(availableTabs, safeIndex, event.key);
        if (nextIndex < 0) return;
        event.preventDefault();
        selectTab(availableTabs[nextIndex].value);
        tabRefs.current[nextIndex]?.focus();
      }}>
        {availableGroups.map((group) => <section key={group.label} role="presentation" className="min-w-max"><h2 aria-hidden="true" className="mb-1 text-xs font-semibold uppercase tracking-wide text-[var(--admin-muted)]">{group.label}</h2><div className="flex gap-1">{group.tabs.map((tab) => {
          const index = availableTabs.findIndex((item) => item.value === tab.value);
          return <button
            key={tab.value}
            ref={(element) => { tabRefs.current[index] = element; }}
            id={`finance-tab-${tab.value}`}
            type="button"
            role="tab"
            aria-label={`${group.label}: ${tab.label}`}
            aria-selected={tab.value === activeTab.value}
            aria-controls="finance-tabpanel"
            tabIndex={tab.value === activeTab.value ? 0 : -1}
            className={`relative min-h-11 rounded-t-md px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)] ${tab.value === activeTab.value ? "bg-[var(--admin-primary-soft)] text-[#713f12] after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-full after:bg-[var(--admin-primary-strong)]" : "text-[var(--admin-muted)] hover:bg-[var(--admin-secondary)] hover:text-[var(--admin-foreground)]"}`}
            onClick={() => selectTab(tab.value)}
          >{tab.label}</button>;
        })}</div></section>)}
      </div>
      <section id="finance-tabpanel" role="tabpanel" aria-labelledby={`finance-tab-${activeTab.value}`} tabIndex={0} className="min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-focus)]">
        <Suspense fallback={<AdminAsyncState kind="loading" />}>
          <activeTab.Page embedded />
        </Suspense>
      </section>
    </> : <AdminAsyncState kind="forbidden" />}
  </AdminPageContent></AdminPage>;
}
