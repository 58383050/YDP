import { runObserved } from '../platform/request-chain.js';
import { setTimeout as delay } from 'node:timers/promises';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { discoverPendingIdentities } from '../identity/startup-discovery.js';
import { resolveDiscoveryWork } from '../identity/input-resolve.js';
import { createDefaultSources } from '../misc-search/sources.js';
import { httpGet, galleryGet } from '../platform/http-get.js';
import { galleryBooruOrigin } from '../../shared/gallery-booru.js';
import { isLineFault } from '../platform/network-health.js';
import { outcomeFromResponse, parseRetryAfterMs } from '../platform/failure.js';
import { auxiliaryEgressOf } from '../platform/egress-ports.js';

const UNAVAILABLE = Object.freeze({ outcome: 'uncertain', candidates: Object.freeze([]), retry: true });
const CANCELLED = Object.freeze({ ok: false, outcome: 'cancelled' });
const YANDE_IMAGE_TIMEOUT_MS = 45_000;
const YANDE_IMAGE_IDLE_TIMEOUT_MS = 15_000;
const MAX_YANDE_IMAGE_RETRIES = 2;

// [选择] 同一出口只重读一次线路故障。限流、授权和持续失败仍交给整轮退避。
async function readYande(request, isCurrent) {
  const result = await request();
  return isLineFault(result.outcome) && isCurrent() ? request() : result;
}

function createYandeImageSearch(libraryRepo, searchSources, matches) {
  const iqdb = searchSources.find(({ id }) => id === 'iqdb');
  return async ({ relPath, contentKey }) => {
    if (contentKey && matches.has(contentKey)) return matches.get(contentKey);
    const response = await iqdb.query({ path: join(libraryRepo.getConfig().libraryRoot, relPath) });
    const ids = response.candidates.map(({ workId }) => workId);
    if (contentKey && response.status === 'ok') matches.set(contentKey, ids);
    return ids;
  };
}

function onSite(clientFor, source, request, category, options) {
  return clientFor.runSite
    ? clientFor.runSite(source, request, category, undefined, options)
    : request(auxiliaryEgressOf(source === 'D' ? 'D' : 'Y'));
}

export function profileRequester(clientFor, fetchGet = galleryGet) {
  const origins = clientFor.profileOrigins?.();
  const request = async (site, path) => {
    if (galleryBooruOrigin(site)) {
      const result = await clientFor(site).fetchArtist(path, { profile: true });
      if (!result.ok) return { errorKind: result.outcome, status: 0 };
      return { status: 200, body: JSON.stringify(result.artist ? [result.artist] : []) };
    }
    const target = new URL(path, origins?.get(site) ?? clientFor(site).origin);
    return onSite(clientFor, site, egress => fetchGet(target.href, { timeoutMs: 30000, egress }));
  };
  if (origins) request.sites = [...origins.keys()];
  return request;
}

export function discoverPendingArtists({
  identityRepo, libraryRepo, clientFor, pool, portObserver, pixivAuthorization, publish, indexed, artistId,
  wait = (ms) => delay(ms, undefined, { ref: false }),
  searchSources = createDefaultSources(), searchYandeImages,
  fetchGet = httpGet, records, splitLocal,
}) {
  const pausedSources = new Set();
  // 优先与完整发现共用一次搜图，退避后允许重新获得命中。
  const matches = new Map();
  const reported = new Set();
  const retryAfter = new Map();
  const yandeImageFailures = new Map();
  function shouldRetry(source, result, outcome) {
    const key = source + ':' + outcome;
    if (outcome !== 'ok' && !reported.has(key)) {
      reported.add(key);
      console.warn(`startup identity request failed source=${source} outcome=${outcome}`);
    }
    // 本地端口可在本轮恢复。保留失败项重试，后续作品重新取授权和端口。
    if (outcome === 'no_eligible_port') return true;
    const pause = ['requires_login', 'http_401', 'http_403', 'http_429'].includes(outcome);
    const delayMs = pause || outcome === 'http_503' ? parseRetryAfterMs(result?.retryAfter, Date.now()) : 0;
    if (pause || delayMs > 0) {
      pausedSources.add(source);
      retryAfter.set(source, Math.max(retryAfter.get(source) ?? 0, delayMs));
      return true;
    }
    return isLineFault(outcome) || ['cancelled', 'error', 'wrong_endpoint'].includes(outcome)
      || /^http_5\d\d$/.test(outcome);
  }

  const yandeLinks = new Map();
  async function pixivAuth() {
    return await pixivAuthorization();
  }
  async function findYande(pid, isCurrent) {
    const known = yandeLinks.get(pid);
    if (known) return known;
    if (pausedSources.has('Y')) return UNAVAILABLE;
    const result = await readYande(() => onSite(clientFor, 'Y', egress => clientFor('Y').fetchPosts({
      tags: `source:*${pid}*`, limit: 100, egress,
    })), isCurrent);
    if (!isCurrent()) return CANCELLED;
    if (shouldRetry('Y', result, result.outcome)) return { ...result, retry: true };
    yandeLinks.set(pid, result);
    return result;
  }
  async function findDanbooru(pid) {
    if (pausedSources.has('D')) return UNAVAILABLE;
    const result = await records.findDanbooru(pid);
    return { ...result, retry: shouldRetry('D', result, result.outcome) };
  }
  async function folderPosts(platform, name, isCurrent) {
    if (pausedSources.has(platform)) return UNAVAILABLE;
    const request = () => onSite(clientFor, platform, egress => clientFor(platform).fetchPosts({
      tags: name, limit: 100, egress,
    }));
    const result = platform === 'Y' ? await readYande(request, isCurrent) : await request();
    return { ...result, retry: shouldRetry(platform, result, result.outcome) };
  }

  async function lookup({ source, id }, batchCount, isCurrent, authors) {
    if (pausedSources.has(source)) return UNAVAILABLE;
    const auth = source === 'P' ? await pixivAuth() : undefined;
    const accountUid = auth?.accountUid;
    const accountUids = auth?.detailAccountUids?.length ? auth.detailAccountUids : undefined;
    if (!isCurrent()) return CANCELLED;
    if (source === 'P' && accountUid === undefined) {
      return UNAVAILABLE;
    }
    let retry = false;
    const found = await resolveDiscoveryWork(source, id, clientFor,
      async function verifyWork(request, artistName) {
        if (!isCurrent()) return CANCELLED;
        if (pausedSources.has(source)) return { ok: false, outcome: 'no_eligible_port' };
        const key = artistName && `${source}:${artistName}`;
        if (key && authors.has(key)) return authors.get(key);
        let result;
        let outcome;
        if (source === 'P') {
          const task = {
            kind: 'ajax', category: 'catalog', tier: 'background', batchCount,
            ...(accountUids ? { accountUids } : { accountUid }),
          };
          const response = await runObserved(pool, portObserver, task, ({ egress, cookies }) => {
            if (!isCurrent()) return CANCELLED;
            return request({ egress, cookies });
          });
          ({ result, outcome } = response);
          if (response.retryAfterMs) retryAfter.set(source, Math.max(retryAfter.get(source) ?? 0, response.retryAfterMs));
        } else {
          const read = () => onSite(clientFor, source, egress => request({ egress }));
          result = source === 'Y' ? await readYande(read, isCurrent) : await read();
          outcome = result.outcome;
        }
        if (!isCurrent()) return CANCELLED;
        if (shouldRetry(source, result, outcome)) retry = true;
        if (key && result.ok && result.artist) authors.set(key, result);
        return result ?? { ok: false, outcome };
      });
    return { ...found, retry };
  }

  // Artist record + wiki links are Y/D facts; a failed read is retryable only when
  // the shared classifier says so (404 stays a conclusive "no links"). A wiki failure
  // stays a fact even when the artist-page fallback returned links, so every read
  // outcome participates in the retry decision.
  async function readArtistLinks({ platform, id, name }) {
    if (pausedSources.has(platform)) return { ok: false, retry: true, urls: [], wikiUrls: [] };
    try {
      const result = await onSite(clientFor, platform, egress => clientFor(platform).fetchArtistLinks({
        id, name, egress,
      }));
      if (result.ok && result.recordId) {
        const inactive = (result.inactiveUrls ?? []).map(url => ({ url, is_active: false }));
        identityRepo.profilePages.save(platform, String(result.recordId), [...result.urls, ...result.wikiUrls, ...inactive], name);
      }
      const outcomes = [result.outcome, result.wikiOutcome, result.pageOutcome]
        .filter((outcome) => typeof outcome === 'string' && outcome !== 'ok');
      if (outcomes.some((outcome) => shouldRetry(platform, result, outcome))) {
        return { ...result, retry: true };
      }
      return { ...result, retry: false };
    } catch {
      return { ok: false, retry: true, urls: [], wikiUrls: [] };
    }
  }

  // A Pixiv account lead from Y/D links is checked on the same catalog lane as
  // Pixiv work lookups; only an exact UID match counts as present.
  async function verifyPixivAccount(uid, isCurrent) {
    if (pausedSources.has('P')) return { ok: false, retry: true };
    const auth = await pixivAuth();
    if (auth?.accountUid === undefined) return { ok: false, retry: true };
    if (!isCurrent()) return { ok: false, retry: false };
    const accountUids = auth.detailAccountUids?.length ? auth.detailAccountUids : undefined;
    const task = {
      kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 1,
      ...(accountUids ? { accountUids } : { accountUid: auth.accountUid }),
    };
    const { result, outcome } = await runObserved(pool, portObserver, task, ({ egress, cookies }) => {
      if (!isCurrent()) return CANCELLED;
      return clientFor('P').fetchUser(uid, { egress, cookies });
    });
    if (shouldRetry('P', result, outcome)) return { ok: false, retry: true };
    if (!result?.ok) return { ok: false, retry: false };
    identityRepo.profilePages.save('P', uid, result.user.urls ?? [], result.user.name ?? '');
    return {
      ok: true,
      retry: false,
      uid: String(result.user?.uid ?? uid),
      name: String(result.user?.name ?? ''),
    };
  }

  async function readPixivLink(url) {
    const res = await fetchGet(url, { timeoutMs: 10000 });
    const outcome = outcomeFromResponse(res, { verifyEndpoint: false });
    return {
      finalUrl: res.finalUrl,
      ok: outcome === 'ok',
      retry: shouldRetry('P', { retryAfter: res.headers.retryAfter }, outcome),
    };
  }

  function readLocalImage(relPath) {
    return readFile(join(libraryRepo.getConfig().libraryRoot, relPath));
  }

  async function readYandeImage(fileUrl) {
    const url = fileUrl.startsWith('//') ? `https:${fileUrl}` : fileUrl;
    if ((yandeImageFailures.get(url) ?? 0) > MAX_YANDE_IMAGE_RETRIES) return { bytes: null, retry: false };
    if (pausedSources.has('Y')) return { bytes: null, retry: true };
    const res = await onSite(
      clientFor,
      'Y',
      egress => fetchGet(url, {
        timeoutMs: YANDE_IMAGE_TIMEOUT_MS,
        idleTimeoutMs: YANDE_IMAGE_IDLE_TIMEOUT_MS,
        binary: true,
        egress,
      }),
      'identity',
      { tierOf: () => 'identity', phase: 'yande-image' },
    );
    // The decoded pixels are the evidence; a CDN redirect is not a wrong endpoint.
    const outcome = outcomeFromResponse(res, { verifyEndpoint: false });
    if (outcome === 'ok') {
      yandeImageFailures.delete(url);
      return { bytes: res.body, retry: false };
    }
    const retryable = shouldRetry('Y', { retryAfter: res.headers.retryAfter }, outcome);
    if (!retryable) return { bytes: null, retry: false };
    if (outcome === 'no_eligible_port' || pausedSources.has('Y')) return { bytes: null, retry: true };
    const failures = (yandeImageFailures.get(url) ?? 0) + 1;
    yandeImageFailures.set(url, failures);
    return { bytes: null, retry: failures <= MAX_YANDE_IMAGE_RETRIES };
  }

  async function waitForRetry(attempt, site) {
    // [选择] 同进程延迟重试，退避从 30 秒增至 30 分钟；优先服从来源明确的更长等待。
    const backoff = Math.min(30_000 * 4 ** attempt, 1_800_000);
    await wait(Math.max(retryAfter.get(site) ?? 0, backoff));
    if (site === 'Y') matches.clear();
    for (const key of reported) if (key.startsWith(site + ':')) reported.delete(key);
    retryAfter.delete(site);
    pausedSources.delete(site);
  }
  return discoverPendingIdentities({
    splitLocal,
    profileRequest: records && profileRequester(clientFor, fetchGet),
    identityRepo, libraryRepo, lookup, readPixivLink, findYande, indexed, artistId,
    findDanbooru: records && findDanbooru,
    searchYandeImages: searchYandeImages ?? createYandeImageSearch(libraryRepo, searchSources, matches),
    readLocalImage, readYandeImage, readArtistLinks, verifyPixivAccount, folderPosts, publish, waitForRetry,
  });
}
