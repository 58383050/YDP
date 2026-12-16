// preview 是瀑布流可见封面。仲裁仅影响未启动请求，同档保留入队顺序。
export const TIERS = Object.freeze(['detail', 'prefetch', 'preview', 'download', 'background']);

export function rankOf(tier = 'background') {
  return TIERS.indexOf(tier);
}

export function nextGrant(waiters, candidates, at, gateOpen, eligible) {
  let best = null;
  for (const waiter of waiters) {
    const rank = rankOf(waiter.task.tier);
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
