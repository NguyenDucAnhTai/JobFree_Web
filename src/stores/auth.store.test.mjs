import assert from "node:assert/strict";
import test from "node:test";
import { INTERNAL_ROLE } from "../models/internal-role.model.ts";
import { AdminAuthFailure } from "../features/auth/admin-auth.service.ts";
import { createAuthStore, isCurrentAuthorization } from "./auth.store.ts";
import { AdminApiError } from "../api/admin/adminApiClient.ts";
import { adminApi } from "../api/admin/adminApi.config.ts";
import { getDashboardByRole } from "../routes/guard/role-redirect.util.ts";
import { ROUTER_URL } from "../routes/router.const.ts";

const session = (id = "550e8400-e29b-41d4-a716-446655440001", token = "test-access-token") => ({
  access_token: token,
  user: { id },
});

const principal = (overrides = {}) => ({
  id: "550e8400-e29b-41d4-a716-446655440000",
  authSubject: "550e8400-e29b-41d4-a716-446655440001",
  sessionId: "550e8400-e29b-41d4-a716-446655440002",
  name: "Admin User",
  email: "admin@example.test",
  status: "ACTIVE",
  role: INTERNAL_ROLE.ADMIN_SYSTEM,
  capabilities: ["analytics.read"],
  sessionNotAfter: null,
  ...overrides,
});

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function waitForStore(store, predicate) {
  const current = store.getState();
  if (predicate(current)) return Promise.resolve(current);
  return new Promise((resolve) => {
    const unsubscribe = store.subscribe((state) => {
      if (!predicate(state)) return;
      unsubscribe();
      resolve(state);
    });
  });
}

function harness(overrides = {}) {
  let currentSession = overrides.session ?? null;
  let listener;
  const calls = { context: 0, signOut: [], signIn: 0, refresh: 0, getSession: 0 };
  const service = {
    isConfigured: () => overrides.configured ?? true,
    getSession: async () => { calls.getSession += 1; return currentSession; },
    signIn: async () => {
      calls.signIn += 1;
      if (overrides.signIn) return overrides.signIn((value) => { currentSession = value; });
      currentSession = overrides.loginSession ?? session();
      return currentSession;
    },
    refreshSession: async () => {
      calls.refresh += 1;
      const refreshed = overrides.refreshSession
        ? await overrides.refreshSession(currentSession, (value) => { currentSession = value; }, (event, value) => listener?.(event, value))
        : currentSession;
      if (refreshed) currentSession = refreshed;
      return refreshed;
    },
    signOut: async (scope = "global") => {
      calls.signOut.push(scope);
      if (overrides.signOut) return overrides.signOut(scope, (value) => { currentSession = value; });
      if (scope === "local" || overrides.globalLogoutSucceeds !== false) currentSession = null;
      return scope === "global" ? overrides.globalLogoutSucceeds !== false : true;
    },
    subscribe: (callback) => {
      listener = callback;
      return () => { listener = undefined; };
    },
    getSessionContext: async (signal) => {
      calls.context += 1;
      if (overrides.readContext) return overrides.readContext(signal, currentSession);
      return principal(overrides.principalOverrides);
    },
  };
  return {
    store: createAuthStore(service),
    calls,
    emit: (event, authSession = null) => listener?.(event, authSession),
    setSession: (value) => { currentSession = value; },
  };
}

test("restores only a session verified by the Backend", async () => {
  const app = harness({ session: session() });
  await app.store.getState().initialize();
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(app.store.getState().user.role, INTERNAL_ROLE.ADMIN_SYSTEM);
  assert.deepEqual(app.store.getState().user.capabilities, ["analytics.read"]);
});

test("fails closed when Admin auth configuration is unavailable", async () => {
  const app = harness({ configured: false, session: session() });
  await app.store.getState().initialize();
  assert.equal(app.store.getState().status, "unavailable");
  assert.equal(app.store.getState().user, null);
  assert.equal(app.calls.context, 0);
});

test("successful Login waits for verified session context", async () => {
  const app = harness();
  const user = await app.store.getState().login({ email: "admin@example.test", password: " exact password " });
  assert.equal(app.calls.signIn, 1);
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(user.authSubject, session().user.id);
});

test("keeps login in its own unverified state until AUTH-002 completes", async () => {
  const gate = deferred();
  let app;
  app = harness({ readContext: () => gate.promise });
  const pending = app.store.getState().login({ email: "admin@example.test", password: "secret" });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(app.store.getState().status, "verifying-login");
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
  gate.resolve(principal());
  await pending;
  assert.equal(app.store.getState().status, "authenticated");
});

test("AUTH-002 HTTP 500 cleans up Supabase session and preserves only its safe trace ID", async () => {
  const backendFailure = new AdminApiError("backend details must not display", "server", 500, undefined, undefined, undefined, "INTERNAL_ERROR", "b818f0724c402b815b769c63f86d05bc");
  const app = harness({ readContext: async () => { throw backendFailure; } });
  await assert.rejects(
    app.store.getState().login({ email: "admin@example.test", password: "secret" }),
    (error) => error.code === "authorization-unavailable" && error.traceId === "b818f0724c402b815b769c63f86d05bc",
  );
  assert.deepEqual(app.calls.signOut, ["local"]);
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().status, "unavailable");
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
});

test("clears a newly signed-in local session when AUTH-002 verification fails", async () => {
  const app = harness({ readContext: async () => { throw new AdminAuthFailure("session-verification"); } });
  await assert.rejects(app.store.getState().login({ email: "admin@example.test", password: "secret" }));
  assert.deepEqual(app.calls.signOut, ["local"]);
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().status, "unavailable");
});

test("a late AUTH-002 response cannot restore a session after sign-out", async () => {
  const gate = deferred();
  const app = harness({ session: session(), readContext: () => gate.promise });
  const initializing = app.store.getState().initialize();
  await new Promise((resolve) => setImmediate(resolve));
  app.emit("SIGNED_OUT");
  gate.resolve(principal());
  await initializing;
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().status, "unauthenticated");
});

test("concurrent permission refreshes share one AUTH-002 request and update permissions", async () => {
  let refreshed = false;
  const app = harness({
    session: session(),
    readContext: async () => refreshed
      ? principal({ role: INTERNAL_ROLE.ADMIN_DATA, capabilities: ["catalog.read"] })
      : principal(),
  });
  await app.store.getState().initialize();
  app.calls.context = 0;
  refreshed = true;
  await Promise.all([app.store.getState().refreshAuthorization(), app.store.getState().refreshAuthorization()]);
  assert.equal(app.calls.context, 1);
  assert.equal(app.store.getState().user.role, INTERNAL_ROLE.ADMIN_DATA);
  assert.equal(app.store.getState().hasCapability("catalog.read"), true);
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
});

test("global logout clears local authorization and reports remote failure", async () => {
  const app = harness({ session: session(), globalLogoutSucceeds: false });
  await app.store.getState().initialize();
  await app.store.getState().logout();
  assert.deepEqual(app.calls.signOut, ["global", "local"]);
  assert.equal(app.store.getState().user, null);
  assert.match(app.store.getState().lastMessage, /chưa xác nhận được đăng xuất/);
});

test("capability helpers fail closed outside verified authorization and define empty-list behavior", async () => {
  const app = harness({ session: session() });
  await app.store.getState().initialize();
  const state = app.store.getState();
  assert.equal(state.hasAnyCapability([]), false);
  assert.equal(state.hasAllCapabilities([]), true);
  for (const status of ["initializing", "authenticating", "verifying-session", "unavailable", "logging-out", "unauthenticated"]) {
    app.store.setState({ status });
    assert.equal(app.store.getState().hasCapability("analytics.read"), false, status);
    assert.equal(app.store.getState().hasAnyCapability(["analytics.read"]), false, status);
    assert.equal(app.store.getState().hasAllCapabilities([]), false, status);
  }
  app.store.setState({ status: "authenticated", user: principal({ sessionNotAfter: "2000-01-01T00:00:00Z" }) });
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
  assert.equal(isCurrentAuthorization("authenticated", principal({ sessionNotAfter: "2000-01-01T00:00:00Z" })), false);
  assert.equal(isCurrentAuthorization("verifying-session", principal()), false);
});

test("the three supported roles map to their exact protected portal destinations", () => {
  assert.equal(getDashboardByRole(INTERNAL_ROLE.ADMIN_SYSTEM), ROUTER_URL.ADMIN_SYSTEM.DASHBOARD);
  assert.equal(getDashboardByRole(INTERNAL_ROLE.ADMIN_DATA), ROUTER_URL.ADMIN_DATA.DASHBOARD);
  assert.equal(getDashboardByRole(INTERNAL_ROLE.CUSTOMER_SUPPORT), ROUTER_URL.CUSTOMER_SUPPORT.DASHBOARD);
});

test("logout during AUTH-002 prevents its late response from restoring authorization", async () => {
  const gate = deferred();
  const app = harness({ session: session(), readContext: () => gate.promise });
  const restoring = app.store.getState().initialize();
  await new Promise((resolve) => setImmediate(resolve));
  const loggingOut = app.store.getState().logout();
  gate.resolve(principal());
  await Promise.all([restoring, loggingOut]);
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().status, "unauthenticated");
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
});

test("logout queues behind a pending login and stale login cannot restore its session", async () => {
  const gate = deferred();
  const app = harness({ signIn: async (setSession) => { await gate.promise; const value = session(); setSession(value); return value; } });
  const loggingIn = app.store.getState().login({ email: "a@example.test", password: "secret" });
  await new Promise((resolve) => setImmediate(resolve));
  const loggingOut = app.store.getState().logout();
  gate.resolve();
  await Promise.allSettled([loggingIn, loggingOut]);
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().status, "unauthenticated");
  assert.deepEqual(app.calls.signOut, ["global"]);
});

test("a newer login is not cleared by an older pending AUTH-002 response", async () => {
  const firstContext = deferred();
  let signInCount = 0;
  let active = null;
  const firstSession = session("550e8400-e29b-41d4-a716-446655440011", "token-a");
  const secondSession = session("550e8400-e29b-41d4-a716-446655440012", "token-b");
  const app = harness({
    signIn: async (setSession) => {
      signInCount += 1;
      active = signInCount === 1 ? firstSession : secondSession;
      setSession(active);
      return active;
    },
    readContext: async () => active === firstSession ? firstContext.promise : principal({ authSubject: secondSession.user.id }),
  });
  const first = app.store.getState().login({ email: "a@example.test", password: "a" });
  await new Promise((resolve) => setImmediate(resolve));
  const second = app.store.getState().login({ email: "b@example.test", password: "b" });
  firstContext.resolve(principal({ authSubject: firstSession.user.id }));
  await assert.rejects(first);
  const user = await second;
  assert.equal(user.authSubject, secondSession.user.id);
  assert.equal(app.store.getState().status, "authenticated");
  assert.deepEqual(app.calls.signOut, []);
});

test("same-account session replacement revalidates and rejects old context", async () => {
  const gate = deferred();
  const replacementContext = deferred();
  const firstContextStarted = deferred();
  const replacementContextStarted = deferred();
  const oldSession = session("550e8400-e29b-41d4-a716-446655440001", "old-token");
  const newSession = session("550e8400-e29b-41d4-a716-446655440001", "new-token");
  let contextCalls = 0;
  let oldContextSignal;
  const newContextSessionId = "550e8400-e29b-41d4-a716-446655440099";
  const app = harness({ session: oldSession, readContext: (signal) => {
    contextCalls += 1;
    if (contextCalls === 1) {
      oldContextSignal = signal;
      firstContextStarted.resolve();
      return gate.promise;
    }
    replacementContextStarted.resolve();
    return replacementContext.promise;
  } });
  const restoring = app.store.getState().initialize();
  await firstContextStarted.promise;
  app.setSession(newSession);
  app.emit("TOKEN_REFRESHED", newSession);
  assert.equal(oldContextSignal.aborted, true);
  assert.equal(app.store.getState().status, "verifying-session");
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
  await assert.rejects(adminApi.request("GET", "protected-fixture"), { kind: "authentication" });
  gate.resolve(principal({ sessionId: "550e8400-e29b-41d4-a716-446655440098" }));
  await restoring;
  await replacementContextStarted.promise;
  assert.equal(app.store.getState().status, "verifying-session");
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
  replacementContext.resolve(principal({ sessionId: newContextSessionId }));
  await waitForStore(app.store, (state) => state.status === "authenticated" && state.user?.sessionId === newContextSessionId);
  assert.equal(app.store.getState().user?.sessionId, newContextSessionId);
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(contextCalls, 2);
});

test("401 refresh is bounded and concurrent failures share one verification", async () => {
  const refreshGate = deferred();
  const app = harness({ session: session(), refreshSession: () => refreshGate.promise });
  await app.store.getState().initialize();
  app.calls.context = 0;
  app.calls.refresh = 0;
  const failure = new AdminApiError("expired", "authentication", 401);
  const first = app.store.getState().handleApiAuthError(failure);
  const second = app.store.getState().handleApiAuthError(failure);
  await new Promise((resolve) => setImmediate(resolve));
  refreshGate.resolve(session("550e8400-e29b-41d4-a716-446655440001", "refreshed-token"));
  await Promise.all([first, second]);
  assert.equal(app.calls.refresh, 1);
  assert.equal(app.calls.context, 1);
  assert.equal(app.store.getState().status, "authenticated");
});

test("only CAPABILITY_REQUIRED causes authorization-context refresh", async () => {
  const app = harness({ session: session() });
  await app.store.getState().initialize();
  app.calls.context = 0;
  await app.store.getState().handleApiAuthError(new AdminApiError("other forbidden", "forbidden", 403, undefined, undefined, undefined, "UNRECOGNIZED_TEST_CODE"));
  assert.equal(app.calls.context, 0);
  await app.store.getState().handleApiAuthError(new AdminApiError("capability", "forbidden", 403, undefined, undefined, undefined, "CAPABILITY_REQUIRED"));
  assert.equal(app.calls.context, 1);
  assert.equal(app.store.getState().status, "authenticated");
});

test("an unrelated business 503 leaves the verified session intact", async () => {
  const app = harness({ session: session() });
  await app.store.getState().initialize();
  app.calls.context = 0;
  await app.store.getState().handleApiAuthError(new AdminApiError("dependency unavailable", "dependency-unavailable", 503, undefined, undefined, undefined, "DEPENDENCY_UNAVAILABLE"));
  assert.equal(app.calls.context, 0);
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(app.store.getState().hasCapability("analytics.read"), true);
});

test("AUTH-002 dependency failure removes all authorization and capability access", async () => {
  const app = harness({ session: session(), readContext: async () => { throw new AdminApiError("unavailable", "dependency-unavailable", 503, undefined, undefined, undefined, "DEPENDENCY_UNAVAILABLE"); } });
  await app.store.getState().initialize();
  assert.equal(app.store.getState().status, "unavailable");
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
});

test("failed logout fences a still-persisted SDK session from silent restoration", async () => {
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  } });
  try {
  const oldSession = session();
  const app = harness({ session: oldSession, signOut: async (scope) => {
    if (scope === "global") return false;
    throw new Error("local cleanup unavailable");
  } });
  await app.store.getState().initialize();
  app.calls.context = 0;
  await app.store.getState().logout();
  assert.equal(app.store.getState().status, "unauthenticated");
  app.emit("SIGNED_IN", oldSession);
  const reloaded = harness({ session: oldSession });
  await reloaded.store.getState().initialize();
  assert.equal(reloaded.calls.context, 0);
  assert.equal(reloaded.store.getState().user, null);
  assert.equal(reloaded.store.getState().status, "unauthenticated");
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, "localStorage", previousStorage);
    else delete globalThis.localStorage;
  }
});

test("authorization refresh suspends capabilities and business API access until AUTH-002 succeeds", async () => {
  for (const failure of [
    new AdminApiError("expired", "authentication", 401),
    new AdminApiError("capability", "forbidden", 403, undefined, undefined, undefined, "CAPABILITY_REQUIRED"),
  ]) {
    const gate = deferred();
    const app = harness({ session: session(), readContext: async (_signal, _session) =>
      app.calls.context === 1 ? principal() : gate.promise,
    });
    await app.store.getState().initialize();
    app.calls.context = 1;
    const pending = app.store.getState().handleApiAuthError(failure);
    assert.equal(app.store.getState().status, "verifying-session");
    assert.equal(app.store.getState().user, null);
    assert.equal(app.store.getState().hasCapability("analytics.read"), false);
    await assert.rejects(adminApi.request("GET", "protected-fixture"), { kind: "authentication" });
    gate.resolve(principal());
    await pending;
    assert.equal(app.store.getState().status, "authenticated");
    assert.equal(app.store.getState().hasCapability("analytics.read"), true);
  }
});

test("failed AUTH-002 during authorization refresh leaves no prior capability available", async () => {
  const app = harness({
    session: session(),
    readContext: async () => {
      if (app.calls.context === 1) return principal();
      throw new AdminApiError("dependency unavailable", "dependency-unavailable", 503, undefined, undefined, undefined, "DEPENDENCY_UNAVAILABLE");
    },
  });
  await app.store.getState().initialize();
  await app.store.getState().refreshAuthorization();
  assert.equal(app.store.getState().status, "unavailable");
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
});

test("401 refresh and its TOKEN_REFRESHED event share one AUTH-002 verification", async () => {
  const oldSession = session();
  const renewed = session(oldSession.user.id, "renewed-token");
  const app = harness({
    session: oldSession,
    refreshSession: async (_current, setSession, emit) => {
      setSession(renewed);
      emit("TOKEN_REFRESHED", renewed);
      return renewed;
    },
  });
  await app.store.getState().initialize();
  app.calls.context = 0;
  await app.store.getState().handleApiAuthError(new AdminApiError("expired", "authentication", 401));
  assert.equal(app.calls.context, 1);
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(app.store.getState().user.authSubject, renewed.user.id);
});

test("TOKEN_REFRESHED during AUTH-002 rechecks once with the newest token", async () => {
  const gate = deferred();
  const oldSession = session();
  const renewed = session(oldSession.user.id, "renewed-during-context");
  let contextCalls = 0;
  const app = harness({
    session: oldSession,
    readContext: () => {
      contextCalls += 1;
      if (contextCalls === 1) return principal();
      if (contextCalls === 2) return gate.promise;
      return principal({ sessionId: "550e8400-e29b-41d4-a716-446655440099" });
    },
  });
  await app.store.getState().initialize();
  const refreshing = app.store.getState().refreshAuthorization();
  await new Promise((resolve) => setImmediate(resolve));
  app.setSession(renewed);
  app.emit("TOKEN_REFRESHED", renewed);
  gate.resolve(principal());
  await refreshing;
  assert.equal(contextCalls, 3);
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(app.store.getState().user.sessionId, "550e8400-e29b-41d4-a716-446655440099");
});

test("SIGNED_OUT during a pending 401 refresh prevents authorization restoration", async () => {
  const gate = deferred();
  const app = harness({ session: session(), refreshSession: () => gate.promise });
  await app.store.getState().initialize();
  const refreshing = app.store.getState().handleApiAuthError(new AdminApiError("expired", "authentication", 401));
  await new Promise((resolve) => setImmediate(resolve));
  app.emit("SIGNED_OUT");
  gate.resolve(session());
  await refreshing;
  assert.equal(app.store.getState().status, "unauthenticated");
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
});

test("logout during a pending 401 refresh keeps authorization cleared", async () => {
  const gate = deferred();
  const app = harness({ session: session(), refreshSession: () => gate.promise });
  await app.store.getState().initialize();
  const refreshing = app.store.getState().handleApiAuthError(new AdminApiError("expired", "authentication", 401));
  await new Promise((resolve) => setImmediate(resolve));
  const loggingOut = app.store.getState().logout();
  assert.equal(app.store.getState().status, "logging-out");
  gate.resolve(session());
  await Promise.all([refreshing, loggingOut]);
  assert.equal(app.store.getState().status, "unauthenticated");
  assert.equal(app.store.getState().user, null);
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
});

test("new login during an older 401 refresh wins after the serialized refresh settles", async () => {
  const gate = deferred();
  const oldSession = session("550e8400-e29b-41d4-a716-446655440011", "old-token");
  const nextSession = session("550e8400-e29b-41d4-a716-446655440012", "new-token");
  const app = harness({
    session: oldSession,
    refreshSession: () => gate.promise,
    signIn: async (setSession) => { setSession(nextSession); return nextSession; },
    readContext: async (_signal, current) => principal({ authSubject: current.user.id }),
  });
  await app.store.getState().initialize();
  const refreshing = app.store.getState().handleApiAuthError(new AdminApiError("expired", "authentication", 401));
  await new Promise((resolve) => setImmediate(resolve));
  const loggingIn = app.store.getState().login({ email: "next@example.test", password: "secret" });
  gate.resolve(oldSession);
  await refreshing;
  const user = await loggingIn;
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(app.store.getState().user.authSubject, nextSession.user.id);
  assert.equal(user.authSubject, nextSession.user.id);
});

test("obsolete authorization expiry cannot expire a replacement context in the same generation", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  let contextCalls = 0;
  const app = harness({ session: session(), readContext: async () => {
    contextCalls += 1;
    const deadline = contextCalls === 1 ? 100 : 500;
    return principal({ sessionNotAfter: new Date(Date.now() + deadline).toISOString() });
  } });
  await app.store.getState().initialize();
  await app.store.getState().initialize();
  t.mock.timers.tick(150);
  assert.equal(app.store.getState().status, "authenticated");
  t.mock.timers.tick(350);
  assert.equal(app.store.getState().status, "unauthenticated");
});

test("null sessionNotAfter clears the previous authorization expiry timer", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  let contextCalls = 0;
  const app = harness({ session: session(), readContext: async () => {
    contextCalls += 1;
    return principal({ sessionNotAfter: contextCalls === 1 ? new Date(100).toISOString() : null });
  } });
  await app.store.getState().initialize();
  await app.store.getState().initialize();
  t.mock.timers.tick(200);
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(app.store.getState().user.sessionNotAfter, null);
});

test("authorization expiry cannot invalidate a session while a replacement context is verifying", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  const gate = deferred();
  let contextCalls = 0;
  const app = harness({ session: session(), readContext: () => {
    contextCalls += 1;
    return contextCalls === 1
      ? principal({ sessionNotAfter: new Date(100).toISOString() })
      : gate.promise;
  } });
  await app.store.getState().initialize();
  const refreshing = app.store.getState().refreshAuthorization();
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(200);
  assert.equal(app.store.getState().status, "verifying-session");
  assert.equal(app.store.getState().hasCapability("analytics.read"), false);
  gate.resolve(principal({ sessionNotAfter: new Date(Date.now() + 1000).toISOString() }));
  await refreshing;
  assert.equal(app.store.getState().status, "authenticated");
});

test("account switching before expiry prevents an old account timer from expiring the new session", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  const firstSession = session("550e8400-e29b-41d4-a716-446655440031", "account-a");
  const nextSession = session("550e8400-e29b-41d4-a716-446655440032", "account-b");
  const app = harness({
    session: firstSession,
    readContext: async (_signal, current) => principal({
      authSubject: current.user.id,
      sessionNotAfter: current.user.id === firstSession.user.id ? new Date(100).toISOString() : null,
    }),
  });
  await app.store.getState().initialize();
  app.setSession(nextSession);
  app.emit("SIGNED_IN", nextSession);
  t.mock.timers.tick(0);
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(200);
  assert.equal(app.store.getState().status, "authenticated");
  assert.equal(app.store.getState().user.authSubject, nextSession.user.id);
});

test("logout before authorization expiry leaves no active expiry timer", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  const app = harness({ session: session(), principalOverrides: { sessionNotAfter: new Date(100).toISOString() } });
  await app.store.getState().initialize();
  await app.store.getState().logout();
  t.mock.timers.tick(200);
  assert.equal(app.store.getState().status, "unauthenticated");
  assert.equal(app.store.getState().user, null);
});
