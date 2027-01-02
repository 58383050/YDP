// B06 M3 封面取图与原比例缩放转换（F07 单一职责拆分：只负责来源选择、本地保比例缩放与远端按需取图）。
import { resizeCover } from '../image/raster.js';
import {
  classifyImageMetadata, classifyPartialImage, isAnimatable, decodeImage, ANIMATABLE_EXCLUDED,
} from '../image/format.js';
import { httpGet } from '../platform/http-get.js';
import { pageIndexOf } from '../platform/page-key.js';
import { classifyOutcome, outcomeFromResponse, previewFallbackPermitted } from '../platform/failure.js';
import { imageRequestHeaders } from '../platform/image-headers.js';
import { displaySourceOf, isUsableSource } from '../waterfall/display-source.js';
import { isLineFault } from '../platform/network-health.js';

const IMAGE_TIMEOUT_MS = 20000;
const PREFIX_BYTES = 65536;
const DEFAULT_MAX_COVER_PX = 800;
const THUMB_COVER_PX = 320;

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

  async function transferImage(url, options, prefixOnly) {
    const observed = [];
    let received = 0;
    let capped = false;
    const ac = prefixOnly ? new AbortController() : null;
    const fetched = await fetchRemote(url, prefixOnly ? {
      ...options,
      signal: ac.signal,
      onChunk: (chunk) => {
        observed.push(chunk);
        received += chunk.byteLength;
        if (received >= PREFIX_BYTES && !capped) {
          capped = true;
          ac.abort();
        }
      },
    } : options);
    if (capped) {
      return { ok: true, body: Buffer.concat(observed).subarray(0, PREFIX_BYTES), partial: true };
    }
    // 问题：Bluesky 等站点原图接口会 307 跳转到对象存储/CDN 域名，默认 verifyEndpoint=true 会误判 wrong_endpoint 导致整站封面 100% 失败并跳过相似度；
    // 图片取件关闭端点一致校验，非图片/登录页跳转仍由后续 decodeImage 解码拦截。
    const outcome = outcomeFromResponse(fetched, { verifyEndpoint: false });
    if (options.headers?.range && fetched.status === 416) return { ok: false, rangeRejected: true, outcome };
    if (outcome === 'ok') return { ok: true, body: fetched.body, partial: fetched.status === 206 };
    if ((fetched.status === 200 || fetched.status === 206) && outcome === 'timeout' && observed.length) {
      return { ok: false, outcome, observed };
    }
    return { ok: false, outcome, retryAfter: fetched.headers?.retryAfter };
  }

  async function probeOriginalPrefix(transfer, url) {
    const fetched = await transfer(url, 'original', true);
    if (fetched.ok) {
      const motion = await classifyPartialImage(fetched.body);
      if (motion === 'animated') return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
      return { ok: true };
    }
    if (fetched.observed?.length) {
      const motion = await classifyPartialImage(Buffer.concat(fetched.observed));
      if (motion === 'animated') return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
    }
    // 硬约束：已有可用显示图时，即使接口与 64 KiB 前缀均无法识别，也绝不回退全量下载原图。
    return { ok: true };
  }

  async function probeRemoteImage(transfer, url, phase) {
    const fetched = await transfer(url, phase, false);
    if (!fetched.ok) return fetched;
    try {
      const decoded = await decodeImage(fetched.body, { raster: true });
      return { ok: true, meta: decoded.meta, input: decoded.input };
    } catch (error) {
      if (error.code === ANIMATABLE_EXCLUDED) {
        return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
      }
      return { ok: false, outcome: 'read_failed' };
    }
  }

  async function renderCover(image, variant) {
    if (!image.ok) return image;
    const { meta, input } = image;
    try {
      const maxPx = variant === 'thumb' ? THUMB_COVER_PX : maxCoverPx;
      // JXL 无本地编码器：封面统一转 webp，避免把 PNG 字节标成 image/jxl。
      if (meta.contentType === 'image/jxl' || meta.width > maxPx || meta.height > maxPx) {
        return { ok: true, ...(await resizeCover(image, maxPx)) };
      }
      return { ok: true, bytes: Buffer.from(input), contentType: meta.contentType };
    } catch {
      return { ok: false, outcome: 'read_failed' };
    }
  }

  // 同一作品的两路显示资源：缩略图取 preview，样本图取 sample；
  // 优先消费抓取接口元数据判动静（普通 .jpg 零原图请求，明显动图零图片请求）；
  // PNG/未知格式在已有显示图时仅发 64 KiB Range 前缀探测，绝不回退全量下载原图。
  // Y 站由用户明确放弃动静图判断（skipMotionCheck），避免大量 PNG 作品每次都多发一次原图 Range 探测拖慢封面吞吐。
  async function supplyRemoteCover({ url, previewUrl, sampleUrl, fileExt, tags, illustType }, transfer, variant, { skipMotionCheck = false } = {}) {
    const metaMotion = skipMotionCheck ? 'static' : classifyImageMetadata({ url, fileExt, tags, illustType });
    if (metaMotion === 'animated') return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
    const displayUrl = variant === 'thumb' ? (previewUrl ?? sampleUrl) : sampleUrl;
    const display = displayUrl != null && displayUrl !== url
      ? await renderCover(await probeRemoteImage(transfer, displayUrl, 'display'), variant)
      : null;
    if (display?.outcome === 'http_429' || display?.reason === ANIMATABLE_EXCLUDED) return display;
    if (display?.ok) {
      if (metaMotion === 'static') return display;
      const checked = await probeOriginalPrefix(transfer, url);
      return checked.ok ? display : checked;
    }
    return renderCover(await probeRemoteImage(transfer, url, 'original'), variant);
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
        illustType: page?.illustType ?? res.illustType ?? null,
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
      fileExt: work?.fileExt ?? work?.file_ext ?? null,
      tags: work?.tags ?? null,
      illustType: work?.illustType ?? null,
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
      // 优先复用列表抓取缓存下来的图片 URL，省掉每张图一次 detail 元数据请求；若缓存地址失效则清缓存回退查一次 detail。
      const client = clients(row.source);
      const cachedMeta = !pSession ? client?.cachedWork?.(row.sourcePid) : null;
      const usedCache = Boolean(cachedMeta?.url || cachedMeta?.sampleUrl || cachedMeta?.previewUrl);
      const resolved = usedCache
        ? { ok: true, ...cachedMeta, accountUid: null }
        : pSession
          ? await withPool(poolTier, pSession, resolve, onWaiter, gatePort, true)
          : await runSite(row.source, resolve, 'detail', undefined, { phase: 'metadata', variant, tierOf });
      const transfer = (url, phase, prefixOnly) => {
        const baseHeaders = imageRequestHeaders({ platform: row.source, clients });
        const send = egress => transferImage(url, {
          binary: true,
          gallerySource: ['P', 'D', 'Y', 'G', 'R34'].includes(row.source) && url.startsWith('https:') ? row.source : null,
          timeoutMs: IMAGE_TIMEOUT_MS,
          headers: prefixOnly ? { ...baseHeaders, range: 'bytes=0-65535' } : baseHeaders,
          egress,
        }, prefixOnly);
        return pSession
          ? withPool(poolTier, resolved, send, onWaiter, gatePort, false)
          : runSite(row.source, send, 'cover', undefined, { phase, variant, tierOf });
      };
      const coverOptions = { skipMotionCheck: row.source === 'Y' };
      let attempt = resolved.ok ? await supplyRemoteCover(resolved, transfer, variant, coverOptions) : resolved;
      if (usedCache && !attempt.ok && attempt.outcome !== 'http_429' && attempt.reason !== ANIMATABLE_EXCLUDED) {
        client?.evictCachedWork?.(row.sourcePid);
        const fresh = await runSite(row.source, resolve, 'detail', undefined, { phase: 'metadata', variant, tierOf });
        attempt = fresh.ok ? await supplyRemoteCover(fresh, transfer, variant, coverOptions) : fresh;
      }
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
          const decoded = await decodeImage(localBytes, { raster: true });
          const maxPx = variant === 'thumb' ? THUMB_COVER_PX : maxCoverPx;
          return { ok: true, ...(await resizeCover(decoded, maxPx)) };
        } catch {
          // 本地原图缺失、不可解码或损坏：回退远端获取（742）
        }
      }
    }
    return fetchFromRemote(facts, poolTier, onWaiter, gatePort, variant);
  }

  return { fetchCover };
}
