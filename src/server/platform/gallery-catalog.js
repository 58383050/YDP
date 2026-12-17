import { galleryBooruOrigin, galleryBooruUrl } from '../../shared/gallery-booru.js';
import { proxyUrlOf } from './proxy-egress.js';
import { defaultsToDirect } from '../../shared/site-egress.js';
import { auxiliaryEgressOf } from './egress-ports.js';
import { workIdOf } from './adapters/booru-work-id.js';
import { isImageFileName } from '../image/file-name.js';
import { firstPartyOrigin } from './firstparty.js';
import { firstPartyCatalog } from './firstparty-catalog.js';

function pixivPage(groups, id, row, uid) {
  if (String(row.user?.id) !== String(uid) || !Number.isSafeInteger(row.count) ||
      !Number.isSafeInteger(row.num) || row.num < 0 || row.num >= row.count) {
    throw new Error('invalid_pixiv_page');
  }
  const work = groups.get(id) ?? { pages: new Map(), pageCount: row.count, tags: row.tags };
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

export function createGalleryCatalog(extract, source, origin, galleryAccounts, portCredentials) {
  const pending = new Map();
  const firstParty = firstPartyOrigin(source);
  return function catalog(target, egress = auxiliaryEgressOf(source), sample = false) {
    const url = firstParty ? target : galleryUrl(source, origin, target);
    const direct = egress?.kind === 'direct' || (!egress && defaultsToDirect(source));
    const proxy = direct ? null : egress?.kind === 'port' || egress?.kind === 'proxy' ? proxyUrlOf(egress) : undefined;
    const key = JSON.stringify([url, proxy, sample, egress?.accountUid]);
    if (!pending.has(key)) {
      const recorder = source === 'R34' ? undefined : egress?.recorder;
      const token = recorder?.attempt(egress.port ?? 0);
      pending.set(key, collect(target, url, proxy, egress, sample).then(result => {
        const status = Number(/^http_(\d{3})$/.exec(result.outcome)?.[1]);
        recorder?.done(token, result.ok ? { ok: true } : status ? { status, headers: { retryAfter: result.retryAfter } } : { errorKind: result.outcome });
        return result;
      }).finally(() => pending.delete(key)));
    }
    return pending.get(key);
  };

  async function collect(target, url, proxy, egress, sample) {
    try {
      if (firstParty) return await firstPartyCatalog(source, target, extract, proxy, galleryAccounts, egress?.accountUid);
      const attempt = auth => readCatalog(target, { platform: source, url, proxy, ...(sample && { range: '1' }), ...(auth && { auth }) },
        source === 'R34' ? egress : undefined);
      if (galleryBooruOrigin(source)) return galleryAccounts ? await galleryAccounts.run(source, proxy, attempt, egress?.accountUid) : await attempt();
      const cookie = (source === 'D' || source === 'Y') && egress?.port && portCredentials?.(egress.port, source)?.cookies;
      return await attempt(cookie && { cookie, domain: new URL(origin).hostname });
    } catch (error) {
      return { ok: false, outcome: error.outcome ?? 'read_failed', ...(error.retryAfter && { retryAfter: error.retryAfter }) };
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
        if ([row.preview_url, row.sample_url, row.preview_file_url].includes(row.file_url)) {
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
