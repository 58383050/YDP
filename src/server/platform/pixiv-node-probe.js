import { clashRuntime, retryClashRead } from './clash-node.js';
import { withProbeKernel } from './clash-probe-kernel.js';
import { pixivNodeTier, preferPixivNodes } from './pixiv-node-ranking.js';
import { createExitCache, parseExitIp } from './exit-ip.js';
import { LIMITS } from './limits.js';

export async function measure(name, port, { probe, echoUrl, targetUrl, cache }) {
  const options = { egress: { kind: 'port', port }, freshProxy: true, timeoutMs: 8000 };
  const start = performance.now();
  const page = await probe(targetUrl, options);
  const delay = performance.now() - start;
  if (!page.ok || page.status !== 200 || page.wrongEndpoint || page.headers.cfMitigated ||
      !page.body.trim()) return null;
  const cached = cache?.read(name);
  if (cached) return { name, ip: cached, delay };
  const echo = await probe(echoUrl, options);
  if (!echo.ok || echo.status !== 200 || echo.wrongEndpoint) return null;
  const ip = parseExitIp(echo.body);
  if (ip) cache?.save(name, ip);
  return ip ? { name, ip, delay } : null;
}

// Already selected nodes can be timed through their real listeners without any controller writes.
export async function measureActiveNodes(initial, options) {
  const active = new Map();
  for (const port of options.targets ?? LIMITS.PORT_CANDIDATES.slice(1)) {
    const name = initial.get(port)?.now;
    if (name && !active.has(name)) active.set(name, port);
  }
  const samples = await Promise.all([...active].map(([name, port]) => measure(name, port, options)));
  const after = await options.controller.groups();
  return samples.filter(item => item && after.get(active.get(item.name))?.now === item.name);
}

export async function scanPixivPool(names, options) {
  const { controller, lanes } = options;
  const pending = [...names.entries()].sort(([, left], [, right]) =>
    pixivNodeTier(left) - pixivNodeTier(right)).values();
  const samples = [];
  async function worker({ port, listener }) {
    for (const [index, name] of pending) {
      if (options.signal?.aborted) return;
      try {
        await controller.select(port, name);
        if ((await controller.groups()).get(port)?.now !== name) continue;
        samples[index] = await measure(name, listener, options);
      } catch {
        // A failed selection or transport never supplies a delay or an IP.
      }
    }
  }
  await Promise.all(lanes.map(worker));
  return samples.filter(Boolean);
}

export function recentMeasurements(samples, url, names, scan, refresh = false) {
  const previous = samples.get(url);
  if (!refresh && previous?.until > Date.now() && names.every(name => previous.names.has(name))) return previous.result;
  const entry = { names: new Set(names), until: Date.now() + 30 * 60_000, result: scan() };
  samples.set(url, entry);
  function discard() {
    if (samples.get(url) === entry) samples.delete(url);
  }
  entry.result.then(rows => { if (!rows.length) discard(); }, discard);
  return entry.result;
}

export function createPixivPreference(baseUrl, { runtimeOf = clashRuntime, runKernel = withProbeKernel, samples = new Map() } = {}) {
  // A small, public same-site resource measures latency only. Login still verifies the account separately.
  const cache = createExitCache(Date.now);
  const targetUrl = new URL('/favicon.ico', baseUrl).href;
  return async function preferNodes({ reservedIp, echoUrl, probe, isCurrent, beforeAssign, verify, signal, targets }) {
    try {
      const runtime = await retryClashRead(runtimeOf);
      if (!runtime) throw Error('runtime_unavailable');
      const options = { probe, echoUrl, targetUrl, cache, signal, controller: runtime.controller, targets };
      const plan = await preferPixivNodes({
        controller: runtime.controller, reservedIp, isCurrent, beforeAssign, verify, targets,
        scan: (names, initial) => recentMeasurements(samples, targetUrl, names, async () => {
          const active = await measureActiveNodes(initial, options);
          const measured = new Set(active.map(item => item.name));
          const remaining = names.filter(name => !measured.has(name));
          if (!remaining.length || signal?.aborted) return active;
          try {
            const other = await runKernel(runtime, (controller, lanes) =>
              scanPixivPool(remaining, { ...options, controller, lanes }));
            return [...active, ...other];
          } catch {
            console.warn('Pixiv 隔离探测中断，仅对本轮实测的在用节点排重和复验', active.length);
            return active;
          }
        }, true),
      });
      if (plan && plan.size < (targets?.length ?? LIMITS.PORT_CANDIDATES.length - 1)) {
        console.warn('Pixiv 独立出口分配不足，已分配口数', plan.size);
      }
      return plan;
    } catch (error) {
      console.warn('Pixiv 节点优选无法完成，未核验的端口暂停', error.code ?? error.name);
      throw error;
    }
  };
}
