import { isCurrentAuthorization, useAuthStore } from "@/stores";

export type CatalogAuthorization = Readonly<{ scope: string; generation: number }>;
let activeScope = "";
let generation = 0;

function readScope() {
  const auth = useAuthStore.getState();
  if (!isCurrentAuthorization(auth.status, auth.user) || !auth.user) return "";
  const relevantCapabilities = auth.user.capabilities
    .filter((item) => item === "catalog_pricing_priority.manage" || item === "operations.dashboard.read")
    .sort()
    .join(",");
  return `${auth.user.id}:${auth.user.authSubject}:${auth.user.sessionId}:${relevantCapabilities}`;
}

function syncScope() {
  const next = readScope();
  if (next !== activeScope) {
    activeScope = next;
    generation += 1;
  }
}

useAuthStore.subscribe(syncScope);
syncScope();

export function captureCatalogAuthorization(requiredCapability?: string): CatalogAuthorization | null {
  syncScope();
  if (requiredCapability && !useAuthStore.getState().hasCapability(requiredCapability)) return null;
  return activeScope ? { scope: activeScope, generation } : null;
}

export function isCatalogAuthorizationCurrent(snapshot: CatalogAuthorization) {
  syncScope();
  return snapshot.scope === activeScope && snapshot.generation === generation;
}
