import { createRequestClock } from './request-clock.js';
import { requestInterval } from './request-interval.js';
import { createRule34Requests } from './rule34-requests.js';

// @state-holder request-lanes — shared request clocks by site and proxy, global R34 clock and tag lookups.
const rule34 = createRule34Requests();
const clocks = new Map();

export function requestClock({ platform, proxy, binary }) {
  if (platform === 'R34') return rule34;
  const key = JSON.stringify([platform, URL.parse(proxy)?.origin, Boolean(binary && platform === 'P')]);
  if (!clocks.has(key)) clocks.set(key, createRequestClock(requestInterval(platform, binary), platform === 'BILIBILI'));
  return clocks.get(key);
}
