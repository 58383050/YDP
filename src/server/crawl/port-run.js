import { WINDOW_MS } from './port-observer-query.js';
import { compareRows, createPortTimeline, createPortTotals } from './port-timeline.js';

export function createPortRun(runStart) {
  const latest = new Map();
  const lastNodes = new Map();
  const nodes = new Map();
  const exits = new Map();
  const conflicts = new Map();
  const pending = new Map();
  const ports = new Map();
  const chainById = new Map();
  const switches = new Map();
  const failedChains = new WeakSet();
  const totals = createPortTotals();

  function timelines(row) {
    if (!ports.has(row.port)) ports.set(row.port, new Map());
    const routes = ports.get(row.port);
    return [...new Set([undefined, row.detail.source])].map(source => {
      if (!routes.has(source)) routes.set(source, createPortTimeline());
      return routes.get(source);
    });
  }

  const MAX_CHAINS = 4096;
  const MAX_SWITCHES_PER_PORT = 200;

  function pruneChains() {
    if (chainById.size <= MAX_CHAINS) return;
    for (const [k, c] of chainById) {
      if (chainById.size <= MAX_CHAINS) return;
      if (!failedChains.has(c)) chainById.delete(k);
    }
    while (chainById.size > MAX_CHAINS) {
      chainById.delete(chainById.keys().next().value);
    }
  }

  function trackChain(row, append) {
    const key = row.detail.chainId;
    if (key == null) return;
    if (!chainById.has(key)) chainById.set(key, []);
    const chain = chainById.get(key);
    if (append) {
      chain.unshift(row);
      if (chain.length > 1 && compareRows(row, chain[1]) < 0) chain.sort(compareRows).reverse();
    }
    if (!['ok', 'pending'].includes(row.outcome)) failedChains.add(chain);
    pruneChains();
    if (!failedChains.has(chain)) return;
    for (const port of new Set(chain.map(item => item.port))) {
      if (!switches.has(port)) switches.set(port, []);
      const ordered = switches.get(port);
      const prior = ordered.indexOf(chain);
      if (prior >= 0) ordered.splice(prior, 1);
      const position = ordered.findIndex(other => compareRows(other[0], chain[0]) < 0);
      ordered.splice(position < 0 ? ordered.length : position, 0, chain);
      if (ordered.length > MAX_SWITCHES_PER_PORT) ordered.length = MAX_SWITCHES_PER_PORT;
    }
  }

  function append(id, entry) {
    const { port, ts, kind, outcome, status, detail, nodeRef, exitIp, verified } = entry;
    const row = { id, port, ts, kind, outcome, status, detail, node_ref: nodeRef, exit_ip: exitIp, verified };
    latest.set(port, row);
    if (nodeRef != null) lastNodes.set(port, nodeRef);
    if (kind === 'exit-check') {
      if (verified && exitIp) {
        exits.set(port, { ip: exitIp, at: ts });
        conflicts.delete(port);
      } else exits.delete(port);
      if (ts >= runStart) nodes.set(port, nodeRef);
    }
    if (!verified && exitIp && detail.conflictWith != null) conflicts.set(port, row);
    if (ts < runStart) return;
    if (outcome === 'pending') pending.set(id, row);
    for (const timeline of timelines(row)) timeline.append(row);
    if (outcome !== 'pending') totals.finish(row);
    trackChain(row, true);
  }

  function complete(id, result) {
    const row = pending.get(id);
    if (!row) return;
    pending.delete(id);
    row.outcome = result.outcome;
    row.status = result.status;
    row.detail = typeof result.detail_json === 'string' ? JSON.parse(result.detail_json) : (result.detail ?? row.detail);
    for (const timeline of timelines(row)) timeline.finish(row);
    totals.finish(row);
    trackChain(row, false);
  }

  function select(port, source, now, options) {
    const timeline = ports.get(port)?.get(source);
    const facts = timeline ? timeline.select(now - WINDOW_MS, options) : { rows: [] };
    return { chains: switches, chainById, ...facts };
  }

  return { append, complete, select, portNumbers: () => ports.keys(), requests: () => totals.summary(false).run,
    pending, latest, nodes, exits, lastNodes, conflicts };
}
