import { LIMITS } from './limits.js';
import { firstPartySources } from './firstparty.js';

const intervals = Object.freeze({
  ...Object.fromEntries(firstPartySources.map(source => [source, 1500])),
  P: LIMITS.AJAX_SLOW_BATCH_MIN_INTERVAL_MS,
  D: 800, Y: 800, S: 800, G: 400, R34: 1000,
  TWITTER: 3000, DEVIANTART: 3000, TUMBLR: 2000, WEIBO: 2000, BILIBILI: 3000,
});

export function requestInterval(source, binary = false) {
  if (source === 'P' && binary) return LIMITS.IMAGE_LARGE_BATCH_MIN_INTERVAL_MS;
  return intervals[source] ?? 0;
}
