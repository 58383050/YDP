// 429 运行期节点顺延协调器（seq 239 / GM-196）：
// - 收到端口 429 后立即将当前节点及出口 IP 写入唯一节点冷却表；
// - 固定单节点口（如 7911）与全节点冷却态不强切，按冷却等待处理；
// - 候选口按既有优先级列表（pixiv-node-ranking）顺延到下一个可用且独立出口的最快节点；
// - 绝不中断在途请求、绝不覆写外部手动选点、绝不清零或缩短 port-pool 的 GM-196 端口冷却；
// - 冷却到期后由 node-cooldown 单一 unref 定时器唤醒等待端口，无轮询。
import { clashRuntime, nodeAlias, retryClashRead } from './clash-node.js';
import { withProbeKernel } from './clash-probe-kernel.js';
import { parseExitIp } from './exit-ip.js';
import { LIMITS } from './limits.js';
import { createNodeCooldown } from './node-cooldown.js';
import { measureActiveNodes, recentMeasurements, scanPixivPool } from './pixiv-node-probe.js';
import { preferPixivNodes } from './pixiv-node-ranking.js';

const INFLIGHT_DRAIN_MS = 8000;
const INFLIGHT_POLL_MS = 50;
const DEFAULT_FAULT_COOLDOWN_MS = 180_000;

export function createNodeFailover({
  scope = 'P',
  targetUrl,
  echoUrl,
  cooldown = createNodeCooldown(),
  samples = new Map(),
  runtimeOf = clashRuntime,
  runKernel = withProbeKernel,
  probe: initialProbe,
  readNode: initialReadNode,
  pool,
  fixedPorts = () => [LIMITS.PORT_CANDIDATES[0]],
  nodeExitStore = null,
  retireAgent: initialRetireAgent = () => {},
  onSwitched: initialOnSwitched,
  onNodeRecovered,
  onCooldownWait,
  now = () => Date.now(),
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  signal,
} = {}) {
  // @state-holder node-429-failover — single-flight per-port switches and cooldown-waiting ports.
  const inFlight = new Map();
  const inFlightNodes = new Map();
  const waitingPorts = new Map();

  let probe = initialProbe;
  let readNode = initialReadNode;
  let retireAgent = initialRetireAgent;
  let onSwitched = initialOnSwitched;
  let disposed = false;

  const isCooling = (node) => cooldown.isCooling({ scope, name: node?.name, ip: node?.ip });
  const onProbeRateLimited = (info) => cooldown.markCooling({ scope, ...info });

  const unsubscribe = cooldown.onExpire(({ scopes, entries, at }) => {
    if (disposed || signal?.aborted || !scopes.has(scope) || waitingPorts.size === 0) return;
    const readyPorts = [];
    for (const [port, until] of waitingPorts) {
      if (until > at) continue;
      waitingPorts.delete(port);
      readyPorts.push(port);
    }
    if (!readyPorts.length) return;
    onNodeRecovered?.({ scope, ports: readyPorts, expired: entries.filter((e) => e.scope === scope), at });
  });

  function attach(hooks = {}) {
    if (hooks.probe) probe = hooks.probe;
    if (hooks.readNode) readNode = hooks.readNode;
    if (hooks.retireAgent) retireAgent = hooks.retireAgent;
    if (hooks.onSwitched) onSwitched = hooks.onSwitched;
  }

  async function drainInFlight(port) {
    if (!pool?.hasInFlight) return true;
    const deadline = now() + INFLIGHT_DRAIN_MS;
    while (pool.hasInFlight(port) && !signal?.aborted && !disposed && now() < deadline) {
      await wait(INFLIGHT_POLL_MS);
    }
    return !signal?.aborted && !disposed && !pool.hasInFlight(port);
  }

  async function runFailover(port, { exitKey, retryAfter, retryAfterMs, cooldownUntil, invalidateExit = false }) {
    if (disposed || signal?.aborted) return { switched: false, reason: 'aborted' };

    let runtime;
    try {
      runtime = await retryClashRead(runtimeOf);
    } catch {
      runtime = null;
    }
    if (!runtime?.controller) {
      const waitMs = cooldown.remainingMs({ scope, ip: exitKey });
      return { switched: false, reason: 'runtime_unavailable', waitMs };
    }

    let groups;
    try {
      groups = await runtime.controller.groups();
    } catch {
      const waitMs = cooldown.remainingMs({ scope, ip: exitKey });
      return { switched: false, reason: 'controller_unavailable', waitMs };
    }

    const group = groups.get(port);
    const currentNode = group?.now ?? null;
    if (currentNode) {
      inFlightNodes.set(port, currentNode);
      if (invalidateExit) nodeExitStore?.invalidate(nodeAlias(currentNode));
    }

    const cooled = cooldown.markCooling({
      scope,
      name: currentNode,
      ip: exitKey,
      retryAfter,
      retryAfterMs,
      cooldownUntil,
    });

    const isFixed = fixedPorts().includes(port)
      || group?.type !== 'Selector'
      || !Array.isArray(group.all)
      || group.all.length <= 1;
    if (isFixed) {
      waitingPorts.set(port, cooled.until);
      onCooldownWait?.({ port, reason: 'fixed_node_cooling_wait', waitMs: cooled.remainingMs, until: cooled.until });
      return { switched: false, reason: 'fixed_node_cooling_wait', waitMs: cooled.remainingMs, cooledNode: currentNode };
    }

    if (!(await drainInFlight(port))) {
      const reason = disposed || signal?.aborted ? 'aborted' : 'port_busy';
      return { switched: false, reason, waitMs: cooled.remainingMs, cooledNode: currentNode };
    }

    const occupied = (ip) => pool?.exitOwner?.(ip, port) != null;
    const verified = new Map();
    const probeOptions = {
      probe,
      echoUrl,
      targetUrl,
      cache: nodeExitStore?.asNameCache(nodeAlias),
      signal,
      controller: runtime.controller,
      targets: [port],
      isCooling,
      onRateLimited: onProbeRateLimited,
    };

    const plan = await preferPixivNodes({
      controller: runtime.controller,
      reservedIp: null,
      targets: [port],
      occupied,
      isCooling,
      isCurrent: () => !disposed && !signal?.aborted && !pool?.hasInFlight?.(port),
      beforeAssign: () => {
        retireAgent(port);
      },
      scan: (names, initial) => recentMeasurements(samples, targetUrl, names, async () => {
        if (!probe) return [];
        const active = await measureActiveNodes(initial, probeOptions);
        const measured = new Set(active.map((item) => item.name));
        const remaining = names.filter((name) => !measured.has(name));
        if (!remaining.length || signal?.aborted) return active;
        try {
          const other = await runKernel(runtime, (controller, lanes) =>
            scanPixivPool(remaining, { ...probeOptions, controller, lanes }));
          return [...active, ...other];
        } catch {
          return active;
        }
      }, false, now),
      verify: async (targetPort, expected) => {
        if (disposed || signal?.aborted || !probe) return false;
        retireAgent(targetPort);
        const before = readNode ? await readNode(targetPort) : null;
        let res;
        try {
          res = await probe(echoUrl, { egress: { kind: 'port', port: targetPort }, freshProxy: true, timeoutMs: 8000 });
        } catch {
          return false;
        }
        if (res?.status === 429 || res?.outcome === 'http_429') {
          cooldown.markCooling({
            scope,
            name: expected.name,
            ip: expected.ip,
            retryAfter: res.headers?.retryAfter,
          });
          return false;
        }
        const after = before == null ? null : await readNode(targetPort);
        if (before && after && before !== after) return false;
        const actualIp = res?.ok && res.status === 200 && !res.wrongEndpoint ? parseExitIp(res.body) : null;
        if (!actualIp || actualIp !== expected.ip || occupied(actualIp)) return false;
        if (cooldown.isCooling({ scope, name: expected.name, ip: actualIp })) return false;
        verified.set(targetPort, { ip: actualIp, nodeRef: after, name: expected.name });
        return true;
      },
    }).catch(() => new Map());

    const assigned = plan?.get(port);
    const proof = verified.get(port);
    if (assigned && proof) {
      waitingPorts.delete(port);
      pool?.setExitMapping?.(port, proof.ip);
      const result = {
        switched: true,
        port,
        fromNode: currentNode,
        toNode: proof.name,
        fromIp: exitKey,
        toIp: proof.ip,
        nodeRef: proof.nodeRef,
      };
      onSwitched?.(result);
      return result;
    }

    const latestNow = (await runtime.controller.groups().catch(() => null))?.get(port)?.now;
    if (latestNow && currentNode && latestNow !== currentNode) {
      return { switched: false, reason: 'external_selection_changed', waitMs: 0, cooledNode: currentNode };
    }

    const nextUntil = cooldown.nextExpiry({ scope }) ?? cooled.until;
    const waitMs = Math.max(0, nextUntil - now());
    waitingPorts.set(port, nextUntil);
    onCooldownWait?.({ port, reason: 'all_nodes_cooling', waitMs, until: nextUntil });
    return { switched: false, reason: 'all_nodes_cooling', waitMs, cooledNode: currentNode };
  }

  function startSwitch(port, options) {
    if (disposed || signal?.aborted) return Promise.resolve({ switched: false, reason: 'aborted' });
    const knownNode = inFlightNodes.get(port) ?? null;
    if (options.exitKey || knownNode) {
      cooldown.markCooling({
        scope,
        name: knownNode,
        ip: options.exitKey,
        retryAfter: options.retryAfter,
        retryAfterMs: options.retryAfterMs,
        cooldownUntil: options.cooldownUntil,
      });
    }
    const existing = inFlight.get(port);
    if (existing) return existing;
    const task = runFailover(port, options).finally(() => {
      if (inFlight.get(port) === task) inFlight.delete(port);
      inFlightNodes.delete(port);
    });
    inFlight.set(port, task);
    return task;
  }

  function handleRateLimit({
    port,
    exitKey = null,
    retryAfter = null,
    retryAfterMs = 0,
    cooldownUntil = 0,
  } = {}) {
    return startSwitch(port, { exitKey, retryAfter, retryAfterMs, cooldownUntil, invalidateExit: false });
  }

  function handleTransportFault({
    port,
    exitKey = null,
    cooldownMs = DEFAULT_FAULT_COOLDOWN_MS,
  } = {}) {
    return startSwitch(port, { exitKey, retryAfter: null, retryAfterMs: cooldownMs, cooldownUntil: 0, invalidateExit: true });
  }

  function dispose() {
    disposed = true;
    unsubscribe();
    waitingPorts.clear();
    inFlight.clear();
    inFlightNodes.clear();
  }

  signal?.addEventListener('abort', dispose, { once: true });

  return { handleRateLimit, handleTransportFault, attach, dispose };
}
