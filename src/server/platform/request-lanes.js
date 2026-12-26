import { createRequestClock } from './request-clock.js';
import { requestInterval } from './request-interval.js';
import { createRule34Requests } from './rule34-requests.js';

// @state-holder request-lanes — shared request clocks by site and proxy, plus shared R34 tag lookup cache.
const rule34Types = new Map();
const rule34Pending = new Map();
const clocks = new Map();

export function requestClock({ platform, proxy, binary }) {
  const key = JSON.stringify([platform, URL.parse(proxy)?.origin, Boolean(binary && platform === 'P')]);
  if (!clocks.has(key)) {
    const base = createRequestClock(requestInterval(platform, binary), platform === 'BILIBILI');
    clocks.set(key, platform === 'R34'
      ? createRule34Requests({ clock: base, types: rule34Types, pending: rule34Pending })
      : base);
  }
  return clocks.get(key);
}
