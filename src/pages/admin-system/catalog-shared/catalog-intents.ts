import { useSyncExternalStore } from "react";
import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { captureCatalogAuthorization, isCatalogAuthorizationCurrent, type CatalogAuthorization } from "./catalog-access";

export type CatalogIntent = Readonly<{
  group: string;
  resourceType: string;
  resourceId?: string;
  operation: string;
  versionId?: string;
  expectedVersion?: number;
  authorization: CatalogAuthorization;
  payload: unknown;
  fingerprint: string;
  key: string;
  status: "dispatching" | "unresolved";
}>;
export type CatalogIntentReservation = Readonly<{ intent: CatalogIntent; created: boolean }>;

const intents = new Map<string, CatalogIntent>();
const listeners = new Set<() => void>();
let observedScope = "";
let snapshot: readonly CatalogIntent[] = [];
const notify = () => { snapshot = [...intents.values()]; listeners.forEach((listener) => listener()); };
const currentScope = () => {
  const auth = useAuthStore.getState();
  return isCurrentAuthorization(auth.status, auth.user) && auth.user
    ? `${auth.user.id}:${auth.user.authSubject}:${auth.user.sessionId}:${auth.user.capabilities.filter((item) => item === "catalog_pricing_priority.manage" || item === "operations.dashboard.read").sort().join(",")}`
    : "";
};
const clearWhenScopeChanges = () => {
  const next = currentScope();
  if (observedScope !== next) { observedScope = next; intents.clear(); notify(); }
};
useAuthStore.subscribe(clearWhenScopeChanges);
clearWhenScopeChanges();

function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

export function prepareCatalogIntent(input: {
  group: string; resourceType: string; resourceId?: string; operation: string;
  versionId?: string; expectedVersion?: number; payload: unknown;
}): CatalogIntentReservation | null {
  clearWhenScopeChanges();
  const authorization = captureCatalogAuthorization("catalog_pricing_priority.manage");
  if (!authorization) return null;
  const group = `${authorization.scope}:${authorization.generation}:${input.group}`;
  const payload = freeze(structuredClone(input.payload));
  const fingerprint = JSON.stringify(payload);
  const existing = intents.get(group);
  if (existing) return existing.fingerprint === fingerprint ? { intent: existing, created: false } : null;
  const intent: CatalogIntent = Object.freeze({ ...input, group, authorization, payload, fingerprint, key: crypto.randomUUID(), status: "dispatching" });
  intents.set(group, intent);
  notify();
  return { intent, created: true };
}

export function markCatalogIntentUnresolved(intent: CatalogIntent) {
  clearWhenScopeChanges();
  if (!isCatalogAuthorizationCurrent(intent.authorization) || intents.get(intent.group) !== intent) return;
  intents.set(intent.group, Object.freeze({ ...intent, status: "unresolved" }));
  notify();
}

export function resolveCatalogIntent(intent: CatalogIntent) {
  clearWhenScopeChanges();
  if (!isCatalogAuthorizationCurrent(intent.authorization) || intents.get(intent.group) !== intent) return;
  intents.delete(intent.group);
  notify();
}

export function useCatalogIntents(resourceType: string) {
  const items = useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => snapshot);
  return items.filter((item) => item.resourceType === resourceType);
}
