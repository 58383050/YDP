import { createRequestClock } from './request-clock.js';
import { requestInterval } from './request-interval.js';
import { createRule34Requests } from './rule34-requests.js';

// @state-holder request-lanes — shared request clocks by site and proxy, shared 429 cooldown per site+proxy, plus shared R34 tag lookup cache.
const rule34Types = new Map();
const rule34Pending = new Map();
const clocks = new Map();
const sharedCooldowns = new Map();

export function proxyEndpoint(proxy) {
  const url = URL.parse(proxy);
  return url ? url.protocol + '//' + url.host : proxy ?? 0;
}

// P 与 Booru 站点的二进制图片下载（独立图床 CDN）与 API 列表拆开独立 requestClock，
// 避免封面拉取与目录抓取互相挤占同一把请求间隔锁；429 冷却按 (platform, proxy) 跨车道共享。
const SEPARATE_BINARY_LANES = new Set(['P', 'Y', 'D', 'S', 'G', 'R34']);

export function requestClock({ platform, proxy, binary }) {
  const endpoint = proxyEndpoint(proxy);
  const separate = SEPARATE_BINARY_LANES.has(platform);
  const key = JSON.stringify([platform, endpoint, Boolean(binary && separate)]);
  if (!clocks.has(key)) {
    let shared = null;
    if (separate) {
      const cooldownKey = JSON.stringify([platform, endpoint]);
      shared = sharedCooldowns.get(cooldownKey);
      if (!shared) {
        shared = { until: 0, listeners: new Set() };
        sharedCooldowns.set(cooldownKey, shared);
      }
    }
    const base = createRequestClock(requestInterval(platform, binary), platform === 'BILIBILI', shared);
    clocks.set(key, platform === 'R34'
      ? createRule34Requests({ clock: base, types: rule34Types, pending: rule34Pending })
      : base);
  }
  return clocks.get(key);
}
