import { requestInterval } from '../platform/request-interval.js';

const outcomes = ['ok', '4xx', '5xx', '429', 'network_error'];

export function createPortTotals() {
  const run = Object.fromEntries(outcomes.map(outcome => [outcome, 0]));
  run.last404At = null;
  let samples = 0;
  let elapsed = 0;
  let maxMs = 0;
  let previous;
  let abnormalAt;
  let recoveredAt;
  let success;

  function start(row) {
    if (row.kind !== 'request' || row.detail?.kind !== 'ajax') return;
    if (row.ts - previous < requestInterval(row.detail.source ?? 'P')) {
      abnormalAt = row.ts;
      recoveredAt = undefined;
    } else if (abnormalAt != null) recoveredAt ??= row.ts;
    previous = row.ts;
  }
  function finish(row) {
    if (row.kind !== 'request' || row.outcome === 'pending') return;
    if (outcomes.includes(row.outcome)) run[row.outcome]++;
    if (row.outcome === '4xx' && row.status === 404) run.last404At = Math.max(run.last404At ?? row.ts, row.ts);
    if (row.outcome === 'ok') success = Math.max(success ?? row.ts, row.ts);
    const duration = row.detail?.elapsedMs;
    if (!Number.isFinite(duration)) return;
    samples++;
    elapsed += duration;
    maxMs = Math.max(maxMs, duration);
  }
  function summary(hasActiveWork) {
    const frequency = abnormalAt == null || !hasActiveWork
      ? { abnormal: false, recovered: false, cleared: false }
      : { abnormal: true, recovered: recoveredAt != null, cleared: success > recoveredAt };
    const latency = samples ? { averageMs: Math.round(elapsed / samples), maxMs } : null;
    return { run: { ...run }, frequency, latency };
  }
  return { start, finish, summary };
}

export function compareRows(left, right) {
  return left.ts - right.ts || left.id - right.id;
}

const MAX_RETAINED_EVENTS = 16384;
const WINDOW_MS = 5 * 60 * 1000;

export function createPortTimeline() {
  const history = [];
  const pending = new Set();
  const latest = new Map();
  let firstRow = null;
  let pruned = false;
  let totals = createPortTotals();
  function remember(key, row) {
    if (!latest.has(key) || compareRows(row, latest.get(key)) > 0) latest.set(key, row);
  }
  function prune() {
    if (history.length <= MAX_RETAINED_EVENTS) return;
    const cutoff = history.at(-1).ts - WINDOW_MS;
    let excess = history.length - MAX_RETAINED_EVENTS;
    const kept = [];
    for (const row of history) {
      if (excess > 0 && row.ts < cutoff && !pending.has(row)) {
        excess -= 1;
        pruned = true;
        continue;
      }
      kept.push(row);
    }
    if (kept.length !== history.length) {
      history.length = 0;
      history.push(...kept);
    }
  }
  function finish(row) {
    pending.delete(row);
    totals.finish(row);
    if (row.kind === 'request') remember('concluded', row);
    if (row.outcome === '429' || row.outcome === 'ok' && row.kind === 'request') remember(row.outcome, row);
  }
  function append(row) {
    const late = history.length && compareRows(row, history.at(-1)) < 0;
    firstRow ??= row;
    if (compareRows(row, firstRow) < 0) firstRow = row;
    history.push(row);
    if (row.kind === 'request') remember('request', row);
    if (row.outcome === 'pending') pending.add(row);
    else finish(row);
    if (late) {
      history.sort(compareRows);
      if (!pruned) {
        totals = createPortTotals();
        for (const item of history) {
          totals.start(item);
          if (item.outcome !== 'pending') totals.finish(item);
        }
      } else {
        totals.start(row);
      }
    } else totals.start(row);
    prune();
  }
  function select(since, { eventLimit = null } = {}) {
    let offset = history.length;
    while (offset && history[offset - 1].ts >= since) offset--;
    const rows = history.slice(offset).reverse();
    if (offset || (firstRow && firstRow.ts < since)) {
      const facts = new Set([firstRow, history[0], history.at(-1), ...latest.values(), ...pending].filter(Boolean));
      rows.push(...[...facts].filter(row => row.ts < since).sort(compareRows).reverse());
    }
    return {
      rows,
      summary: totals.summary,
      history: () => (eventLimit != null && history.length > eventLimit ? history.slice(-eventLimit) : history).toReversed(),
    };
  }
  return { append, finish, select };
}
