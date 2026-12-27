import net from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { clashRuntime } from './clash-node.js';
import {
  extractProviderTemplate,
  findMissingListenerEntries,
  groupNameForPort,
  mergeListenersConfig,
  mergeProxyGroupsConfig,
} from './clash-listeners-yaml.js';

function probeLoopbackPort(port, timeoutMs = 250) {
  return new Promise(resolve => {
    const socket = net.connect({ host: '127.0.0.1', port, timeout: timeoutMs });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    const fail = () => {
      socket.destroy();
      resolve(false);
    };
    socket.once('error', fail);
    socket.once('timeout', fail);
  });
}

function readEnabledSitePorts(db) {
  return db
    .prepare('SELECT source, port FROM site_port WHERE enabled = 1 AND port > 0 ORDER BY port, source')
    .all();
}

export function createClashListenerSync({
  db,
  runtimeFile,
  runtimeOf,
  isPortListening = probeLoopbackPort,
  warn = console.warn,
  recoverCooldownMs = 30_000,
  now = Date.now,
}) {
  // @state-holder clash-listener-sync — single-flight coalescer for startup & port-card sync triggers.
  let inFlight = null;
  let dirty = false;
  let lastRecoverAt = -Infinity;
  let lastResult = { ok: true, synced: false, added: [] };

  async function syncOnce(signal) {
    if (signal?.aborted) return { ok: false, synced: false, added: [], reason: 'aborted' };

    const enabledPorts = readEnabledSitePorts(db);
    if (enabledPorts.length === 0) return { ok: true, synced: false, added: [] };

    let runtime;
    try {
      runtime = await (runtimeOf ? runtimeOf() : clashRuntime(runtimeFile ? { runtimeFile } : undefined));
    } catch (error) {
      warn('Clash listener sync skipped:', error?.code ?? error?.name ?? 'runtime_unavailable');
      return { ok: false, synced: false, added: [], reason: 'runtime_unavailable' };
    }
    if (!runtime) return { ok: false, synced: false, added: [], reason: 'runtime_unavailable' };

    const missing = findMissingListenerEntries(runtime.text, enabledPorts);
    if (missing.length === 0) return { ok: true, synced: false, added: [] };

    const activeStates = await Promise.all(
      missing.map(item => isPortListening(item.port).catch(() => false)),
    );
    const unlistening = missing.filter((_, index) => !activeStates[index]);
    if (unlistening.length === 0) return { ok: true, synced: false, added: [] };

    if (signal?.aborted) return { ok: false, synced: false, added: [], reason: 'aborted' };

    const template = extractProviderTemplate(runtime.text);
    const missingGroups = [];
    const enriched = missing.map(item => {
      if (item.proxy || !template) return item;
      const source = enabledPorts.find(row => row.port === item.port)?.source ?? '';
      if (!source || item.port === 7897) return item;
      const proxy = groupNameForPort(source, item.port);
      missingGroups.push(proxy);
      return { ...item, proxy };
    });
    const withGroups = missingGroups.length ? mergeProxyGroupsConfig(runtime.text, missingGroups, template) : runtime.text;
    const payload = mergeListenersConfig(withGroups, enriched);
    try {
      await runtime.controller.reloadConfig({ path: '', payload }, signal);
      return { ok: true, synced: true, added: unlistening.map(item => item.port) };
    } catch (error) {
      warn('Clash listener hot-reload failed:', error?.code ?? error?.message ?? 'reload_failed');
      return { ok: false, synced: false, added: [], reason: 'reload_failed' };
    }
  }

  function sync({ signal } = {}) {
    dirty = true;
    if (inFlight) return inFlight;
    inFlight = (async () => {
      while (dirty && !signal?.aborted) {
        dirty = false;
        lastResult = await syncOnce(signal);
      }
      return lastResult;
    })().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  async function ensurePort(port, signal) {
    if (await isPortListening(port).catch(() => false)) return true;
    const result = await sync({ signal });
    if (signal?.aborted) return false;
    if (await isPortListening(port).catch(() => false)) return true;
    if (!result?.synced) return false;
    for (let attempt = 0; attempt < 5 && !signal?.aborted; attempt += 1) {
      await delay(50, undefined, { signal }).catch(() => {});
      if (signal?.aborted) return false;
      if (await isPortListening(port).catch(() => false)) return true;
    }
    return false;
  }

  async function recoverPort(port, signal) {
    if (!(port > 0) || signal?.aborted) return false;
    if (await isPortListening(port).catch(() => false)) return false;
    const current = now();
    if (current - lastRecoverAt < recoverCooldownMs) return false;
    lastRecoverAt = current;
    return ensurePort(port, signal);
  }

  return { sync, ensurePort, recoverPort };
}
