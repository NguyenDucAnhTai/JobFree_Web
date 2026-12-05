import { isCurrentAuthorization, useAuthStore } from "@/stores";
import { currentFinanceActor } from "./finance-access";

export type FinanceIntent = Readonly<{ scope: string; actorId: string; authSubject: string; sessionId: string; resourceType: string; resourceId: string | null; action: string; payload: Readonly<Record<string, unknown>>; expectedVersion: number | null; key: string; generation: number; createdRevision: number; attempts: number; status: "pending" | "uncertain" | "accepted" | "conflict" }>;
const intents = new Map<string, FinanceIntent>();
const locks = new Map<string, symbol>();
const submitEligibleExecutionIds = new Set<string>();
const listeners = new Set<() => void>();
let revision = 0; let generation = 0; let activeScope = "";
const idFor = (scope: string, resourceType: string, resourceId: string | null, action: string) => `${scope}:${resourceType}:${resourceId ?? "new"}:${action}`;
const resourceKey = (scope: string, resourceType: string, resourceId: string | null) => `${scope}:${resourceType}:${resourceId ?? "new"}`;
function notify() { revision += 1; listeners.forEach((listener) => listener()); }
function syncScope() {
  const auth = useAuthStore.getState(); const next = isCurrentAuthorization(auth.status, auth.user) ? currentFinanceActor()?.scope ?? "" : "";
  if (next === activeScope) return;
  activeScope = next; generation += 1;
  for (const [key, intent] of intents) if (intent.scope !== next) intents.delete(key);
  for (const key of locks.keys()) if (!key.startsWith(`${next}:`)) locks.delete(key);
  submitEligibleExecutionIds.clear();
  notify();
}
useAuthStore.subscribe(syncScope);
syncScope();

export function subscribeFinanceIntents(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
export function financeIntentRevision() { return revision; }
export function financeAuthorizationGeneration() { syncScope(); return generation; }
export function isFinanceAuthorizationGenerationCurrent(scope: string, value: number) { syncScope(); return scope === activeScope && value === generation; }
export function financePendingIntentKeys() { syncScope(); return [...intents].filter(([, intent]) => intent.generation === generation && intent.status === "pending").map(([key]) => key); }
export function getFinanceIntent(scope: string, resourceType: string, resourceId: string | null, action: string) { return scope === activeScope ? intents.get(idFor(scope, resourceType, resourceId, action)) : undefined; }
export function getUnresolvedFinanceIntent(scope: string, resourceType: string, resourceId: string | null) {
  return scope === activeScope ? [...intents.values()].find((intent) => intent.scope === scope && intent.resourceType === resourceType && intent.resourceId === resourceId && ["pending", "uncertain", "accepted", "conflict"].includes(intent.status)) : undefined;
}
export function hasBlockingFinanceIntent(scope: string, resourceType: string, resourceId: string | null, action: string) {
  if (scope !== activeScope) return true;
  return [...intents.values()].some((intent) => intent.scope === scope && intent.resourceType === resourceType && intent.resourceId === resourceId &&
    intent.action !== action && ["pending", "uncertain", "accepted", "conflict"].includes(intent.status) &&
    !(resourceType === "executions" && action === "inquire-execution" && intent.action === "submit-execution"));
}
export function getOrCreateFinanceIntent(actor: Pick<FinanceIntent, "scope" | "actorId" | "authSubject" | "sessionId">, resourceType: string, resourceId: string | null, action: string, payload: Record<string, unknown>, expectedVersion: number | null) {
  if (actor.scope !== activeScope) throw new Error("Authorization changed.");
  const id = idFor(actor.scope, resourceType, resourceId, action); const frozen = Object.freeze({ ...payload }); const previous = intents.get(id);
  if (previous) {
    if (JSON.stringify(previous.payload) !== JSON.stringify(frozen) || previous.expectedVersion !== expectedVersion) throw new Error("An unresolved financial command already exists.");
    return previous;
  }
  const intent: FinanceIntent = Object.freeze({ ...actor, resourceType, resourceId, action, payload: frozen, expectedVersion, key: crypto.randomUUID(), generation, createdRevision: revision + 1, attempts: 0, status: "pending" });
  intents.set(id, intent); notify(); return intent;
}
function current(intent: FinanceIntent) { return intent.generation === generation && intent.scope === activeScope && intents.get(idFor(intent.scope, intent.resourceType, intent.resourceId, intent.action))?.key === intent.key; }
export function markFinanceIntentDispatched(intent: FinanceIntent) { if (!current(intent)) return null; const sent = Object.freeze({ ...intents.get(idFor(intent.scope, intent.resourceType, intent.resourceId, intent.action))!, attempts: intent.attempts + 1 }); intents.set(idFor(intent.scope, intent.resourceType, intent.resourceId, intent.action), sent); notify(); return sent; }
export function setFinanceIntentStatus(intent: FinanceIntent, status: FinanceIntent["status"]) { if (!current(intent)) return; const id = idFor(intent.scope, intent.resourceType, intent.resourceId, intent.action); intents.set(id, Object.freeze({ ...intents.get(id)!, status })); notify(); }
export function clearFinanceIntent(intent: FinanceIntent) { const id = idFor(intent.scope, intent.resourceType, intent.resourceId, intent.action); if (current(intent) && intents.delete(id)) notify(); }
export function clearResolvedFinanceIntents(scope: string, generationAtRead: number, readStartedRevision: number, pendingKeysAtRead: readonly string[], resourceType: string, resourceId: string, version: number) {
  if (!isFinanceAuthorizationGenerationCurrent(scope, generationAtRead)) return;
  let changed = false;
  for (const [key, intent] of intents) if (!pendingKeysAtRead.includes(key) && intent.scope === scope && intent.generation === generationAtRead && intent.createdRevision <= readStartedRevision && intent.resourceType === resourceType && intent.resourceId === resourceId && intent.expectedVersion !== null && intent.expectedVersion < version && intent.status !== "pending") changed = intents.delete(key) || changed;
  if (changed) notify();
}
export function acquireFinanceLock(intent: FinanceIntent) {
  if (!current(intent)) return null; const id = resourceKey(intent.scope, intent.resourceType, intent.resourceId); if (locks.has(id)) return null;
  const token = Symbol(id); locks.set(id, token); const lockGeneration = generation;
  return () => { if (generation === lockGeneration && locks.get(id) === token) locks.delete(id); };
}
export function markFinanceExecutionCreated(intent: FinanceIntent, executionId: string) { if (current(intent) && intent.resourceType === "proposals" && executionId) submitEligibleExecutionIds.add(`${intent.scope}:${executionId}`); }
export function canSubmitFinanceExecution(scope: string, executionId: string) { return scope === activeScope && submitEligibleExecutionIds.has(`${scope}:${executionId}`); }
export function consumeFinanceExecutionSubmit(scope: string, executionId: string) { if (scope !== activeScope) return false; return submitEligibleExecutionIds.delete(`${scope}:${executionId}`); }
