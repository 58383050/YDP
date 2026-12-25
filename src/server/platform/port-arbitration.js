// preview 是瀑布流可见封面，identity 低于常规后台抓取。仲裁仅影响未启动请求，同档保留入队顺序。
export const TIERS = Object.freeze(['detail', 'prefetch', 'preview', 'download', 'background', 'identity']);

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
      const image = waiter.task.kind === 'image';
      const load = image ? 'imageSlots' : 'nextAjaxStart';
      if (!selected || state[load] < selected[load]) selected = state;
      if (!image && !waiter.task.accountUids && !waiter.task.usePortIdentity) break;
    }
    if (selected) best = { waiter, state: selected, rank };
  }
  return best;
}
