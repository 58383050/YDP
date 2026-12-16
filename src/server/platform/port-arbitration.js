const FAIRNESS_WAIT_MS = 30000;

export function rankOf(waiter, at) {
  const { tier } = waiter.task;
  if (tier === 'download' && at - waiter.enqueuedAt >= FAIRNESS_WAIT_MS) return 0;
  if (tier === 'preview') return 1;
  if (tier === 'download') return 2;
  return 3;
}

export function nextGrant(waiters, candidates, at, gateOpen, eligible) {
  let best = null;
  for (const waiter of waiters) {
    const rank = rankOf(waiter, at);
    if ((best && rank >= best.rank) || !gateOpen(waiter, at)) continue;
    let selected;
    for (const state of candidates) {
      if (waiter.onlyPort != null && state.port !== waiter.onlyPort) continue;
      if (!eligible(state, waiter.task, at)) continue;
      if (!selected || state.nextAjaxStart < selected.nextAjaxStart) selected = state;
      if (waiter.task.kind !== 'ajax' || !waiter.task.accountUids) break;
    }
    if (selected) best = { waiter, state: selected, rank };
  }
  return best;
}
