// B06 M3 封面取图与原比例缩放转换（F07 单一职责拆分：只负责来源选择、本地保比例缩放与远端按需取图）。
import sharp from 'sharp';
import {
  classifyPartialImage, isAnimatable, decodeImage, ANIMATABLE_EXCLUDED,
} from '../image/format.js';
import { httpGet } from '../platform/http-get.js';
import { pageIndexOf } from '../platform/page-key.js';
import { classifyOutcome, outcomeFromResponse, previewFallbackPermitted } from '../platform/failure.js';
import { imageRequestHeaders } from '../platform/image-headers.js';
import { displaySourceOf, isUsableSource } from '../waterfall/display-source.js';
import { isLineFault } from '../platform/network-health.js';

const IMAGE_TIMEOUT_MS = 20000;
const DEFAULT_MAX_COVER_PX = 800;
const THUMB_COVER_PX = 320;

// 封面缩放的唯一实现：样本图＝常规封面尺寸；缩略图＝更小尺寸。
// 取哪一路远端资源由调用方按 variant 选择（缩略图＝preview，样本图＝sample）。
async function resizeCover(bytes, maxPx) {
  const out = await sharp(bytes)
    .rotate()
    .resize(maxPx, maxPx, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  return { bytes: out, contentType: 'image/webp' };
}

function isTemporaryOutcome(outcome) {
  if (outcome == null) return true;
  try {
    return classifyOutcome(outcome) === 'temporary';
  } catch {
    return true;
  }
}

export function createCoverFetcher({
  priority,
  clients,
  session,
  readBytes,
  pool = null,
  fetchRemote = httpGet,
  runSite = (source, request) => request(),
  maxCoverPx = DEFAULT_MAX_COVER_PX,
}) {
  async function withPool(poolTier, identity, fn, onWaiter, gatePort, metadata) {
    if (!pool) return fn(undefined, identity);
    let accountUid = identity.accountUid ?? null;
    const tried = [];
    let onlyPort = null;
    for (;;) {
      const options = onlyPort != null ? { onlyPort } : { usePortIdentity: metadata };
      if (tried.length === 0 && gatePort != null) options.gatePort = gatePort;
      const handle = pool.acquire({
        kind: metadata ? 'ajax' : 'image',
        category: metadata ? 'detail' : 'cover',
        tier: poolTier,
        accountUid,
        batch: !metadata, batchCount: 0,
      }, options);
      // 无合格端口（或无匹配账号可用端口）时立即取消排队转退避，绝不占死调度槽阻塞本地封面；
      // 有合格端口但短时满槽时保留在端口池原生高优先级排队，不把可见任务降级退避（F02）。
      if (handle.hasEligible === false) {
        handle.cancel?.();
        Promise.resolve(handle.wait).catch(() => {});
        // F-04 r9：带原口闸门时只是「所有口暂时冷却」，原口须随结果交回调度的下一次排期；
        // 否则下一轮会退化成无原口约束的普通取件，在冷却期内从另一口提前重发。
        return {
          ok: false,
          outcome: 'no_eligible_port',
          ...(options.gatePort != null ? { retryPort: options.gatePort } : {}),
        };
      }
      onWaiter?.((tier) => {
        poolTier = tier;
        handle.setTier?.(tier);
      });
      let grant;
      try {
        grant = await handle.wait;
      } catch (error) {
        if (error.code !== 'no_eligible_port') throw error;
        return { ok: false, outcome: error.code, retryPort: options.gatePort };
      }
      tried.push(grant.port);
      let result;
      try {
        accountUid = grant.accountUid ?? accountUid;
        const credentials = grant.cookies || accountUid !== identity.accountUid ? { cookies: grant.cookies, accountUid } : identity;
        result = await fn({
          kind: 'port', port: grant.port, source: 'P', recorder: grant.recorder, get tier() { return poolTier; },
        }, credentials);
      } catch (error) {
        result = { ok: false, outcome: 'error', error };
      }
      const verdict = grant.release(result);
      const outcome = verdict?.outcome ?? result?.outcome ?? (result?.ok ? 'ok' : 'error');
      if (outcome === 'http_429') {
        // GM-196：限流头已在结算时进入池冷却；把剩余期限交回调度方，重试不得早于它。
        // retryPort 记下获授口，调度方在真正重发前据它重查池内最新期限（F-04 r7）。
        return {
          ...result,
          ...(verdict?.retryAfterMs ? { retryAfterMs: verdict.retryAfterMs } : {}),
          retryPort: grant.port,
        };
      }
      if (result?.ok || !isLineFault(outcome)) return result;
      const sw = pool.switchPort({ port: grant.port, outcome, tried, accountUid });
      if (!sw.allowed || sw.next == null) return result;
      onlyPort = sw.next;
    }
  }

  async function transferImage(url, options, observeTimeout) {
    const observed = [];
    const fetched = await fetchRemote(url, observeTimeout ? {
      ...options,
      onChunk: chunk => observed.push(chunk),
    } : options);
    const outcome = outcomeFromResponse(fetched);
    if (options.headers?.range && fetched.status === 416) return { ok: false, rangeRejected: true, outcome };
    if (outcome === 'ok') return { ok: true, body: fetched.body, partial: fetched.status === 206 };
    if (fetched.status === 200 && outcome === 'timeout' && observed.length) {
      return { ok: false, outcome, observed };
    }
    return { ok: false, outcome, retryAfter: fetched.headers?.retryAfter };
  }

  async function probeRemoteImage(transfer, url, phase, observeTimeout = false) {
    let fetched = await transfer(url, phase, observeTimeout);
    if (fetched.rangeRejected) fetched = await transfer(url, phase, false);
    if (observeTimeout && fetched.partial) {
      const motion = await classifyPartialImage(fetched.body);
      if (motion === 'static') return { staticConfirmed: true };
      if (motion === 'animated') return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
      fetched = await transfer(url, phase, false);
    }
    if (fetched.ok) {
      try {
        const decoded = await decodeImage(fetched.body);
        return { ok: true, meta: decoded.meta, input: decoded.input };
      } catch (error) {
        if (error.code !== ANIMATABLE_EXCLUDED) return { ok: false, outcome: 'read_failed' };
      }
    } else {
      if (!fetched.observed) return fetched;
      const motion = await classifyPartialImage(Buffer.concat(fetched.observed));
      if (motion !== 'animated') return { ok: false, outcome: fetched.outcome, staticConfirmed: motion === 'static' };
    }
    return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
  }

  async function renderCover(image, variant) {
    if (!image.ok) return image;
    const { meta, input } = image;
    try {
      const maxPx = variant === 'thumb' ? THUMB_COVER_PX : maxCoverPx;
      // JXL 无本地编码器：封面统一转 webp，避免把 PNG 字节标成 image/jxl。
      if (meta.contentType === 'image/jxl' || meta.width > maxPx || meta.height > maxPx) {
        return { ok: true, ...(await resizeCover(input, maxPx)) };
      }
      return { ok: true, bytes: Buffer.from(input), contentType: meta.contentType };
    } catch {
      return { ok: false, outcome: 'read_failed' };
    }
  }

  // 同一作品的两路显示资源：缩略图取 preview，样本图取 sample；原图只作动画门与最终回退。
  // 原图必须先判动画（695/1098）：静态样图不得让动图作品绕过排除。显示资源按 variant 只取一路。
  async function supplyRemoteCover({ url, previewUrl, sampleUrl }, transfer, variant) {
    const displayUrl = variant === 'thumb' ? (previewUrl ?? sampleUrl) : sampleUrl;
    const display = displayUrl != null && displayUrl !== url
      ? await renderCover(await probeRemoteImage(transfer, displayUrl, 'display'), variant)
      : null;
    if (display?.outcome === 'http_429') return display;
    const original = await probeRemoteImage(transfer, url, 'original', display?.ok === true);
    if (display?.ok && (original.ok || original.staticConfirmed)) return display;
    return renderCover(original, variant);
  }

  async function resolveRemoteCoverUrl(row, pageKey, egress, identity) {
    const client = clients(row.source);
    if (row.source === 'P') {
      const res = await client.fetchIllustPages(row.sourcePid, { cookies: identity.cookies, egress });
      if (!res.ok) {
        return {
          url: null, outcome: res.outcome, retryAfter: res.retryAfter, accountUid: identity.accountUid ?? null,
        };
      }
      const page = res.pages[pageIndexOf(pageKey) ?? 0];
      // F05：P 站封面单一权威＝pixiv.js 产出的 coverUrl；绝不回退到可能包含禁用 1:1 裁切图的 originUrl。
      // P 站只提供这一路原比例封面；缩略图与样本图都消费它，不另造裁切资源。
      return {
        url: page?.coverUrl ?? null,
        previewUrl: page?.coverUrl ?? null,
        sampleUrl: page?.coverUrl ?? null,
        accountUid: identity.accountUid ?? null,
      };
    }
    const res = await client.fetchPosts({ tags: `id:${row.sourcePid}`, limit: 1, egress });
    if (!res.ok) return { url: null, outcome: res.outcome, retryAfter: res.retryAfter, accountUid: null };
    const work = res.works[0];
    return {
      url: work?.fileUrl ?? null,
      previewUrl: work?.previewUrl ?? null,
      sampleUrl: work?.sampleUrl ?? null,
      accountUid: null,
    };
  }

  async function fetchFromRemote(facts, poolTier, onWaiter, gatePort = null, variant = 'sample') {
    const display = displaySourceOf(facts.versions, priority.pick);
    const seen = new Set();
    const candidates = [];
    for (const row of facts.versions) {
      if (!isUsableSource(row) || seen.has(row.source)) continue;
      seen.add(row.source);
      candidates.push(row);
    }
    const ordered = candidates.filter((r) => r.source === display).concat(candidates.filter((r) => r.source !== display));
    if (ordered.length === 0) return { ok: false, reason: 'no_source', retryable: true };

    let failure = null;
    let allMissing = true;
    let retryAfterMs = 0;
    let retryPort = null;
    for (const row of ordered) {
      if (failure !== null) {
        if (!isTemporaryOutcome(failure.outcome)) break;
        if (!previewFallbackPermitted(failure.row, row)) continue;
      }
      const pSession = row.source === 'P' ? session('P') : null;
      if (row.source === 'P' && !pSession?.cookies) {
        allMissing = false;
        continue;
      }
      const resolve = async (egress, identity) => {
        const resolved = await resolveRemoteCoverUrl(row, facts.pageKey, egress, identity);
        if (resolved.url) return { ok: true, ...resolved };
        return {
          ok: false, outcome: resolved.outcome ?? 'no_source',
          retryAfter: resolved.retryAfter, skipFailure: resolved.outcome == null,
        };
      };
      if (!pSession) onWaiter?.(tier => { poolTier = tier; });
      const tierOf = () => poolTier;
      const resolved = pSession
        ? await withPool(poolTier, pSession, resolve, onWaiter, gatePort, true)
        : await runSite(row.source, resolve, 'detail', undefined, { phase: 'metadata', variant, tierOf });
      const transfer = (url, phase, observeTimeout) => {
        const send = egress => transferImage(url, {
          binary: true,
          gallerySource: ['P', 'D', 'Y', 'G', 'R34'].includes(row.source) && url.startsWith('https:') ? row.source : null,
          timeoutMs: IMAGE_TIMEOUT_MS,
          // [选择] 有可用显示图才用 64 KiB 前缀判 JPEG，未知时重取完整原图。
          headers: observeTimeout && (row.source === 'Y' || row.source === 'D') && /\.jpe?g(?:[?#]|$)/i.test(url)
            ? { range: 'bytes=0-65535' } : imageRequestHeaders({ platform: row.source, clients }),
          egress,
        }, observeTimeout);
        return pSession
          ? withPool(poolTier, resolved, send, onWaiter, gatePort, false)
          : runSite(row.source, send, 'cover', undefined, { phase, variant, tierOf });
      };
      const attempt = resolved.ok ? await supplyRemoteCover(resolved, transfer, variant) : resolved;
      retryAfterMs = Math.max(retryAfterMs, attempt.retryAfterMs ?? 0);
      if (attempt.retryPort != null) retryPort = attempt.retryPort;
      if (attempt.ok) return attempt;
      if (attempt.retryable === false) {
        return { ok: false, reason: attempt.reason ?? 'cover_unavailable', retryable: false };
      }
      if (!['http_404', 'http_410'].includes(attempt.outcome)) allMissing = false;
      if (!attempt.skipFailure) failure = { row, outcome: attempt.outcome };
    }
    return {
      ok: false,
      reason: 'cover_unavailable',
      retryable: !allMissing,
      ...(retryAfterMs ? { retryAfterMs } : {}),
      ...(retryPort != null ? { retryPort } : {}),
    };
  }

  async function fetchCover(facts, poolTier, onWaiter, gatePort = null, variant = 'sample') {
    if (facts.relPath != null) {
      let localBytes = null;
      try {
        localBytes = await readBytes(facts.relPath);
      } catch {
        localBytes = null;
      }
      if (localBytes != null) {
        if (isAnimatable({ bytes: localBytes })) {
          return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
        }
        try {
          const decoded = await decodeImage(localBytes);
          const maxPx = variant === 'thumb' ? THUMB_COVER_PX : maxCoverPx;
          return { ok: true, ...(await resizeCover(decoded.input, maxPx)) };
        } catch {
          // 本地原图缺失、不可解码或损坏：回退远端获取（742）
        }
      }
    }
    return fetchFromRemote(facts, poolTier, onWaiter, gatePort, variant);
  }

  return { fetchCover };
}
