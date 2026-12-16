import { indexPortChains } from './port-observer-query.js';

export function createPortRun(repository, runStart) {
  const latest = repository.latestObservationPerPort();
  const lastNodes = repository.latestNodeRefPerPort();
  const nodes = new Map();
  const exits = new Map();
  const conflicts = new Map();
  const pending = new Map();
  const rows = [];
  let snapshot;

  function append(id, entry) {
    const { port, ts, kind, outcome, status, detail, nodeRef, exitIp, verified } = entry;
    const row = { id, port, ts, kind, outcome, status, detail, node_ref: nodeRef, exit_ip: exitIp, verified };
    latest.set(port, row);
    if (nodeRef != null) lastNodes.set(port, nodeRef);
    if (kind === 'exit-check') {
      if (verified && exitIp) exits.set(port, { ip: exitIp, at: ts });
      else exits.delete(port);
      if (ts >= runStart) nodes.set(port, nodeRef);
    }
    if (!verified && exitIp && detail.conflictWith != null) conflicts.set(port, row);
    if (ts < runStart) return;
    if (outcome === 'pending') pending.set(id, row);
    rows.push(row);
    snapshot = null;
  }

  function complete(id, result) {
    const row = pending.get(id);
    if (!row) return;
    pending.delete(id);
    row.outcome = result.outcome;
    row.status = result.status;
    row.detail = JSON.parse(result.detail_json);
  }

  function view() {
    if (!snapshot) {
      const ordered = rows.toSorted((left, right) => right.ts - left.ts || right.id - left.id);
      snapshot = { allRows: ordered, rowsByPort: Map.groupBy(ordered, row => row.port),
        chains: indexPortChains(ordered, runStart) };
    }
    return snapshot;
  }

  return { append, complete, view, latest, nodes, exits, lastNodes, conflicts };
}
