import { LIMITS } from './limits.js';
import { environmentEgress, proxyUrlOf } from './proxy-egress.js';

// @state-holder pixiv-ajax-starts — pending HTTP starts by actual proxy origin or direct route.
const lanes = new Map();

export function nextAjaxStart(now) {
  return now + LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS;
}

function wake(key, lane) {
  const remaining = lane.next - Date.now();
  if (remaining > 0) {
    lane.timer = setTimeout(wake, remaining, key, lane);
    if (!lane.pending.length) lane.timer.unref?.();
    return;
  }
  const start = lane.pending.shift();
  if (!start) return lanes.delete(key);
  lane.next = nextAjaxStart(Date.now());
  start();
  wake(key, lane);
}

export function schedulePixivAjax(url, egress, send) {
  const target = URL.parse(url);
  if (!target?.pathname.startsWith('/ajax/') || !/(^|\.)pixiv\.net\.?$/i.test(target.hostname)) return send();
  const route = egress ?? environmentEgress(target)?.egress;
  const key = route && route.kind !== 'direct' ? URL.parse(proxyUrlOf(route))?.origin : 'direct';
  let lane = lanes.get(key);
  if (!lane) {
    lane = { next: 0, pending: [], timer: null };
    lanes.set(key, lane);
  }
  return new Promise(resolve => {
    lane.pending.push(() => resolve(send()));
    if (lane.timer) lane.timer.ref?.();
    else wake(key, lane);
  });
}
