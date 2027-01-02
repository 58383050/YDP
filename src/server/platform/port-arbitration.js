// preview 是瀑布流可见封面，cover 是跨站入库关联触发的封面/详情（高于普通后台抓取、低于下载与前台），identity 低于常规后台抓取。仲裁仅影响未启动请求，同档保留入队顺序。
export const TIERS = Object.freeze(['detail', 'prefetch', 'preview', 'download', 'cover', 'background', 'identity']);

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
      const ajaxLoad = (s) => (waiter.task.accountUids ? s.nextAjaxStart : Math.max(s.nextAjaxStart, at));
      const load = image ? state.imageSlots : ajaxLoad(state);
      const selectedLoad = selected ? (image ? selected.imageSlots : ajaxLoad(selected)) : Infinity;
      if (!selected || load < selectedLoad) selected = state;
    }
    if (selected) best = { waiter, state: selected, rank };
  }
  return best;
}
