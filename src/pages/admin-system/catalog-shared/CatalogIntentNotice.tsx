import { useCatalogIntents } from "./catalog-intents";

export function CatalogIntentNotice({ resourceType }: { resourceType: string }) {
  const intents = useCatalogIntents(resourceType);
  if (!intents.length) return null;
  return <div role="status" className="mb-4 rounded-md border border-[var(--admin-warning)] bg-[var(--admin-warning-background)] p-3 text-sm text-[var(--admin-warning)]">
    Có {intents.length} thao tác {intents.some((intent) => intent.status === "unresolved") ? "chưa xác định được kết quả" : "đang được gửi"}. Hãy tải lại dữ liệu để đối chiếu; không gửi lại thao tác này.
  </div>;
}
