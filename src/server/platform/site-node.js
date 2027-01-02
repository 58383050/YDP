import { clashRuntime, nodeAlias } from './clash-node.js';
import { withProbeKernel } from './clash-probe-kernel.js';
import { measure, measureActiveNodes, scanPixivPool, recentMeasurements } from './pixiv-node-probe.js';
import { preferPixivNodes } from './pixiv-node-ranking.js';
import { parseExitIp } from './exit-ip.js';
import { httpGet } from './http-get.js';

export function createSiteLauncher({ origin, echoUrl, samples = new Map(), cooldown, runtimeOf = clashRuntime, kernel = withProbeKernel,
  probe = httpGet, ensureListener, readNode = null, nodeExitStore = null, scan = (names, options, runtime) => kernel(runtime, (controller, lanes) =>
    scanPixivPool(names, { ...options, controller, lanes })) }) {
  return async function launch({ source, port, signal, ready, reserved, occupied, isRetry = false }) {
    const isCooling = cooldown
      ? (node) => cooldown.isCooling({ scope: source, name: node?.name, ip: node?.ip })
      : undefined;
    const onRateLimited = cooldown
      ? (info) => cooldown.markCooling({ scope: source, ...info })
      : undefined;
    const cache = nodeExitStore?.asNameCache(nodeAlias);
    const options = { probe, echoUrl, targetUrl: new URL('/favicon.ico', origin(source)).href, cache, isCooling, onRateLimited };
    async function assignUniqueOnListener() {
      const runtime = await runtimeOf().catch(() => null);
      if (!runtime?.controller) throw Error('no_unique_exit');
      const liveOptions = { ...options, controller: runtime.controller, targets: [port], signal };
      const plan = await preferPixivNodes({
        controller: runtime.controller,
        targets: [port],
        isCurrent: () => !signal.aborted,
        occupied,
        isCooling,
        scan: (names, initial) => recentMeasurements(samples, options.targetUrl, names, async () => {
          const active = await measureActiveNodes(initial, liveOptions);
          const measured = new Set(active.map(item => item.name));
          const remaining = names.filter(name => !measured.has(name));
          if (!remaining.length || signal.aborted) return active;
          try {
            const other = await scan(remaining, options, runtime);
            return [...active, ...other];
          } catch {
            return active;
          }
        }),
        async verify(target, expected) {
          if (signal.aborted) return false;
          const actual = await measure(expected.name, target, options);
          if (signal.aborted || !actual || actual.ip !== expected.ip || occupied(actual.ip)) return false;
          const after = readNode ? await readNode(target) : null;
          if (signal.aborted) return false;
          if (after) nodeExitStore?.save(after, actual.ip);
          return ready(actual.ip, after);
        },
      });
      if (signal.aborted) return;
      if (!plan?.has(port)) throw Error('no_unique_exit');
    }
    if (ensureListener && await ensureListener(port, signal)) {
      signal.throwIfAborted();
      const before = readNode ? await readNode(port) : null;
      if (signal.aborted) return;
      const persisted = before && !isRetry ? nodeExitStore?.get(before) ?? null : null;
      if (persisted) {
        if (!ready(persisted, before)) await assignUniqueOnListener();
        if (signal.aborted) return;
        await new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }));
        return;
      }
      const res = await probe(echoUrl, { egress: { kind: 'port', port }, freshProxy: true, timeoutMs: 8000 });
      if (signal.aborted) return;
      const after = before == null ? null : await readNode(port);
      if (signal.aborted) return;
      if (before && after && before !== after) throw Error('selection_changed');
      const ip = res?.ok && res.status === 200 && !res.wrongEndpoint ? parseExitIp(res.body) : null;
      if (!ip) {
        if (before) nodeExitStore?.invalidate(before);
        await assignUniqueOnListener();
      } else {
        if (after) nodeExitStore?.save(after, ip);
        if (!ready(ip, after)) await assignUniqueOnListener();
      }
      if (signal.aborted) return;
      await new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }));
      return;
    }
    const runtime = await runtimeOf();
    if (!runtime) throw Error('runtime_unavailable');
    return kernel(runtime, async (controller, lanes, closed) => {
      const taken = new Set();
      const plan = await preferPixivNodes({
        controller, targets: [port], isCurrent: () => !signal.aborted,
        occupied: ip => taken.has(ip) || occupied(ip),
        isCooling,
        async scan(names) {
          const results = await recentMeasurements(samples, options.targetUrl, names, () => scan(names, options, runtime));
          signal.throwIfAborted();
          if (source === 'P') {
            await Promise.all(reserved().map(async fixed => {
              const result = await probe(echoUrl, { egress: { kind: 'port', port: fixed }, freshProxy: true, timeoutMs: 8000 });
              if (result.ok && result.status === 200 && !result.wrongEndpoint) taken.add(parseExitIp(result.body));
            }));
          }
          return results;
        },
        async verify(target, expected) {
          const actual = await measure(source, target, options);
          return !signal.aborted && actual?.ip === expected.ip && ready(actual.ip);
        },
      });
      if (signal.aborted) return;
      if (!plan.has(port)) throw Error('no_unique_exit');
      await Promise.race([closed, new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }))]);
      if (!signal.aborted) throw Error('kernel_stopped');
    }, { port, signal });
  };
}
