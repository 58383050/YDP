import { galleryBooruOrigin, galleryBooruUrl } from '../../shared/gallery-booru.js';
import { proxyUrlOf } from './proxy-egress.js';
import { defaultsToDirect } from '../../shared/site-egress.js';
import { auxiliaryEgressOf } from './egress-ports.js';
import { workIdOf } from './adapters/booru-work-id.js';
import { isImageFileName } from '../image/file-name.js';
import { firstPartyOrigin } from './firstparty.js';
import { firstPartyCatalog } from './firstparty-catalog.js';
import { toPostedAtMs } from './adapters/yandere.js';
import { rankOf } from './port-arbitration.js';

function pixivPage(groups, id, row, uid) {
  if (String(row.user?.id) !== String(uid) || !Number.isSafeInteger(row.count) ||
      !Number.isSafeInteger(row.num) || row.num < 0 || row.num >= row.count) {
    throw new Error('invalid_pixiv_page');
  }
  const work = groups.get(id) ?? { pages: new Map(), pageCount: row.count, tags: row.tags,
    postedAt: toPostedAtMs(row.date, 'date') };
  const prior = work.pages.get(row.num);
  if (work.pageCount !== row.count || (prior && prior.originUrl !== row.file_url)) {
    throw new Error('conflicting_pixiv_page');
  }
  work.pages.set(row.num, { originUrl: row.file_url,
    width: row.count === 1 ? row.width : null, height: row.count === 1 ? row.height : null });
  groups.set(id, work);
}

function galleryUrl(source, origin, target) {
  if (source === 'P') return origin + '/users/' + encodeURIComponent(target) + '/artworks';
  if (galleryBooruOrigin(source)) return galleryBooruUrl(source, target);
  const query = new URLSearchParams({ tags: target });
  return origin + (source === 'D' ? '/posts?' : '/post?') + query;
}

// 问题：yande.re 对小尺寸原图不生成单独 sample，会把 sample_url 直接填成与原图 file_url 相同的 /image/ 地址，
// 原校验一律当作 preview 抛错导致整名画师目录死循环 read_failed；仅当尺寸一致且路径不是 sample/preview 时放行。
function isUnresizedOriginalSample(row, file) {
  if (row.file_url !== row.sample_url) return false;
  if (row.file_url === row.preview_url || row.file_url === row.preview_file_url) return false;
  if (/\/(?:sample|preview)\//i.test(file.pathname)) return false;
  return Number.isFinite(row.width) && row.width > 0
    && Number.isFinite(row.height) && row.height > 0
    && row.sample_width === row.width
    && row.sample_height === row.height;
}

export function createGalleryCatalog(extract, source, origin, galleryAccounts, portCredentials) {
  const pending = new Map();
  const firstParty = firstPartyOrigin(source);
  return function catalog(target, egress = auxiliaryEgressOf(source), sample = false) {
    const url = firstParty ? target : galleryUrl(source, origin, target);
    const direct = egress?.kind === 'direct' || (!egress && defaultsToDirect(source));
    const proxy = direct ? null : egress?.kind === 'port' || egress?.kind === 'proxy' ? proxyUrlOf(egress) : undefined;
    const key = JSON.stringify([url, proxy, sample, egress?.accountUid]);
    let entry = pending.get(key);
    if (!entry) {
      const controller = new AbortController();
      const routes = new Set();
      const route = {
        ...egress,
        signal: controller.signal,
        get tier() {
          let best = 'background';
          for (const item of routes) if (rankOf(item?.tier) < rankOf(best)) best = item.tier;
          return best;
        },
        onProgress() {
          for (const item of routes) item?.onProgress?.();
        },
      };
      const job = collect(target, url, proxy, route, sample).finally(() => pending.delete(key));
      entry = { routes, job, controller };
      pending.set(key, entry);
    }
    const callerSignal = egress?.signal;
    if (callerSignal?.aborted) {
      if (entry.routes.size === 0) entry.controller.abort();
      return Promise.resolve({ ok: false, outcome: 'timeout' });
    }
    entry.routes.add(egress);
    if (!callerSignal) return entry.job;
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        callerSignal.removeEventListener('abort', onAbort);
        entry.routes.delete(egress);
      };
      const onAbort = () => {
        cleanup();
        if (entry.routes.size === 0) entry.controller.abort();
        resolve({ ok: false, outcome: 'timeout' });
      };
      callerSignal.addEventListener('abort', onAbort, { once: true });
      entry.job.then(
        (res) => { cleanup(); resolve(res); },
        (err) => { cleanup(); reject(err); },
      );
    });
  };

  async function collect(target, url, proxy, egress, sample) {
    try {
      if (firstParty) return await firstPartyCatalog(source, target, extract, proxy, galleryAccounts, egress);
      const attempt = auth => readCatalog(target, { platform: source, url, proxy, ...(sample && { range: '1' }), ...(auth && { auth }) },
        egress);
      if (galleryBooruOrigin(source)) return galleryAccounts ? await galleryAccounts.run(source, proxy, attempt, egress?.accountUid, egress) : await attempt();
      const cookie = (source === 'D' || source === 'Y') && egress?.port && portCredentials?.(egress.port, source)?.cookies;
      return await attempt(cookie && { cookie, domain: new URL(origin).hostname });
    } catch (error) {
      return { ok: false, outcome: error.outcome ?? 'read_failed', ...(error.status && { status: error.status }), ...(error.retryAfter && { retryAfter: error.retryAfter }) };
    }
  }

  async function readCatalog(target, query, observation) {
      const requested = source !== 'P' && /^id:(\d+)$/.exec(target)?.[1];
      const groups = new Map();
      if (requested) query.range = '1';
      for await (const row of extract(query, observation)) {
        const id = workIdOf(row.id);
        const file = URL.parse(row.file_url);
        if (!id || !file || !['https:', 'http:'].includes(file.protocol)) throw new Error('invalid_gallery_row');
        if (requested && id !== requested) throw new Error('wrong_gallery_post');
        if ([row.preview_url, row.sample_url, row.preview_file_url].includes(row.file_url)
          && !isUnresizedOriginalSample(row, file)) {
          throw new Error('gallery_preview');
        }
        if (!isImageFileName(file.pathname)) {
          if (requested) throw new Error('gallery_not_image');
          continue;
        }
        if (source === 'P') {
          if (!file.pathname.startsWith('/img-original/')) throw new Error('pixiv_not_original');
          pixivPage(groups, id, row, target);
        } else {
          if (groups.has(id) && groups.get(id).file_url !== row.file_url) throw new Error('conflicting_post');
          groups.set(id, row);
        }
      }
      if (source !== 'P') return { ok: true, outcome: 'ok', body: [...groups.values()] };
      for (const work of groups.values()) {
        if (work.pages.size !== work.pageCount) throw new Error('missing_pixiv_page');
        work.pages = Array.from({ length: work.pageCount }, (_, index) => work.pages.get(index));
      }
      return { ok: true, outcome: 'ok', illustIds: [...groups.keys()], galleryWorks: groups };
  }
}
