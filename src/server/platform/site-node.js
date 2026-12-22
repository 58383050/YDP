import { clashRuntime } from './clash-node.js';
import { withProbeKernel } from './clash-probe-kernel.js';
import { measure, scanPixivPool, recentMeasurements } from './pixiv-node-probe.js';
import { preferPixivNodes } from './pixiv-node-ranking.js';
import { parseExitIp } from './exit-ip.js';
import { httpGet } from './http-get.js';

export function createSiteLauncher({ origin, echoUrl, samples = new Map(), cooldown, runtimeOf = clashRuntime, kernel = withProbeKernel,
  probe = httpGet, ensureListener, scan = (names, options, runtime) => kernel(runtime, (controller, lanes) =>
    scanPixivPool(names, { ...options, controller, lanes })) }) {
  return async function launch({ source, port, signal, ready, reserved, occupied }) {
    const isCooling = cooldown
      ? (node) => cooldown.isCooling({ scope: source, name: node?.name, ip: node?.ip })
      : undefined;
    const onRateLimited = cooldown
      ? (info) => cooldown.markCooling({ scope: source, ...info })
      : undefined;
    const options = { probe, echoUrl, targetUrl: new URL('/favicon.ico', origin(source)).href, isCooling, onRateLimited };
    if (ensureListener && await ensureListener(port, signal)) {
      signal.throwIfAborted();
      const actual = await measure(source, port, options);
      if (signal.aborted) return;
      if (!actual?.ip || !ready(actual.ip)) throw Error('no_unique_exit');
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
          await Promise.all(reserved().map(async fixed => {
            const result = await probe(echoUrl, { egress: { kind: 'port', port: fixed }, freshProxy: true, timeoutMs: 8000 });
            if (result.ok && result.status === 200 && !result.wrongEndpoint) taken.add(parseExitIp(result.body));
          }));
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
