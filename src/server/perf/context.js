import { AsyncLocalStorage } from 'node:async_hooks';
import { safeDetail, sanitizeLocation } from './redact.js';

const MAX_ACTIVE_ITEMS = 24;
const MAX_RECENT_EVENTS = 24;
const PROVIDER_CACHE_MS = 2000;

export function createDiagnosticContext({ clock = Date.now, onChange = null } = {}) {
  // @state-holder perfDiagnosticContext — in-flight HTTP requests, background tasks,
  // recent breadcrumbs, AsyncLocalStorage scope, and live queue providers per instance.
  const asyncStore = new AsyncLocalStorage();
  const activeRequests = new Map();
  const activeTasks = new Map();
  const providers = new Map();
  const recentEvents = [];
  let cachedQueues = null;
  let cachedQueuesAt = 0;
  let nextRequestId = 1;
  let nextTaskId = 1;
  let dirty = false;

  function markDirty(immediate = false) {
    dirty = true;
    if (immediate) onChange?.();
  }

  function pushRecent(entry) {
    recentEvents.push(entry);
    if (recentEvents.length > MAX_RECENT_EVENTS) {
      recentEvents.splice(0, recentEvents.length - MAX_RECENT_EVENTS);
    }
    markDirty(false);
  }

  function startRequest(method, pathname) {
    const id = nextRequestId++;
    const now = clock();
    const record = {
      id,
      method: String(method || 'GET'),
      pathname: sanitizeLocation(pathname || '/'),
      startedAt: now,
    };
    activeRequests.set(id, record);
    markDirty(true);
    return (statusCode = 0, durationMs = null) => {
      activeRequests.delete(id);
      if (statusCode >= 400 || (durationMs != null && durationMs >= 100)) {
        pushRecent({
          at: clock(),
          kind: 'http',
          method: record.method,
          pathname: record.pathname,
          statusCode,
          durationMs: durationMs == null ? null : Math.round(durationMs * 100) / 100,
        });
      }
      markDirty(true);
    };
  }

  function runInContext(meta, fn) {
    if (typeof fn !== 'function') return undefined;
    const now = clock();
    const kind = meta?.kind === 'http' ? 'http' : 'task';
    if (kind === 'http') {
      const scope = {
        kind: 'http',
        method: String(meta?.method || 'GET'),
        pathname: sanitizeLocation(meta?.pathname || '/'),
        startedAt: now,
      };
      return asyncStore.run(scope, () => {
        markDirty(true);
        return fn();
      });
    }
    const id = nextTaskId++;
    const name = String(meta?.name || 'background.task');
    const detail = meta?.detail === undefined ? null : safeDetail(meta.detail, 4);
    const task = { id, kind, name, startedAt: now, detail };
    activeTasks.set(id, task);
    pushRecent({ at: now, kind: 'task.start', name, detail });

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      activeTasks.delete(id);
      markDirty(true);
    };

    let result;
    try {
      result = asyncStore.run(task, () => {
        markDirty(true);
        return fn();
      });
    } catch (error) {
      finish();
      throw error;
    }
    if (result && typeof result.then === 'function') {
      result.then(finish, finish);
      return result;
    }
    finish();
    return result;
  }

  function recordEvent(queue, action, detail = null) {
    pushRecent({
      at: clock(),
      kind: 'scheduler',
      queue: String(queue || 'unknown'),
      action: String(action || 'event'),
      detail: detail === null ? null : safeDetail(detail, 4),
    });
  }

  function registerProvider(name, reader) {
    if (!name || typeof reader !== 'function') return;
    providers.set(String(name), reader);
    cachedQueuesAt = 0;
    markDirty(false);
  }

  function readQueues(force = false) {
    if (providers.size === 0) return null;
    const now = clock();
    if (!force && cachedQueues !== null && now - cachedQueuesAt < PROVIDER_CACHE_MS) {
      return cachedQueues;
    }
    const out = {};
    for (const [name, reader] of providers.entries()) {
      try {
        out[name] = safeDetail(reader(), 4);
      } catch (error) {
        out[name] = { error: error?.message ? safeDetail(error.message, 2) : 'provider_failed' };
      }
    }
    cachedQueues = out;
    cachedQueuesAt = now;
    return out;
  }

  function currentContext() {
    const scope = asyncStore.getStore();
    if (!scope) return null;
    const now = clock();
    return safeDetail({
      ...scope,
      elapsedMs: Math.max(0, now - scope.startedAt),
    }, 4);
  }

  function capture({ forceProviders = false, queueDepth = 0, dropped = 0 } = {}) {
    const now = clock();
    const requests = [];
    for (const item of activeRequests.values()) {
      requests.push({
        id: item.id,
        method: item.method,
        pathname: item.pathname,
        startedAt: item.startedAt,
        elapsedMs: Math.max(0, now - item.startedAt),
      });
    }
    requests.sort((a, b) => a.startedAt - b.startedAt);

    const tasks = [];
    for (const item of activeTasks.values()) {
      tasks.push({
        id: item.id,
        name: item.name,
        startedAt: item.startedAt,
        elapsedMs: Math.max(0, now - item.startedAt),
        detail: item.detail,
      });
    }
    tasks.sort((a, b) => a.startedAt - b.startedAt);

    return {
      capturedAt: now,
      queueDepth,
      dropped,
      activeRequestCount: requests.length,
      activeRequests: requests.slice(0, MAX_ACTIVE_ITEMS),
      activeTaskCount: tasks.length,
      activeTasks: tasks.slice(0, MAX_ACTIVE_ITEMS),
      queues: readQueues(forceProviders),
      recentEvents: recentEvents.slice(-MAX_RECENT_EVENTS),
      asyncContext: currentContext(),
    };
  }

  function isDirty() {
    return dirty || (providers.size > 0 && clock() - cachedQueuesAt >= PROVIDER_CACHE_MS);
  }

  function clearDirty() {
    dirty = false;
  }

  return {
    startRequest,
    runInContext,
    recordEvent,
    registerProvider,
    capture,
    isDirty,
    clearDirty,
  };
}
