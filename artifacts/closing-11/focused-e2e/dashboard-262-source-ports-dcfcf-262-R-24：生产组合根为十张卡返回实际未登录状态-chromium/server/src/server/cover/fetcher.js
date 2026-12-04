// B06 M3 封面取图与原比例缩放转换（F07 单一职责拆分：只负责来源选择、本地保比例缩放与远端按需取图）。
import sharp from 'sharp';
import { isAnimatable, decodeProbe, ANIMATABLE_EXCLUDED } from '../image/format.js';
import { httpGet } from '../platform/http-get.js';
import { pageIndexOf } from '../platform/page-key.js';
import { classifyOutcome, outcomeFromResponse, previewFallbackPermitted } from '../platform/failure.js';
import { imageRequestHeaders } from '../platform/image-headers.js';
import { displaySourceOf } from '../waterfall/display-source.js';

const IMAGE_TIMEOUT_MS = 20000;
const DEFAULT_MAX_COVER_PX = 800;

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
  maxCoverPx = DEFAULT_MAX_COVER_PX,
}) {
  async function withPool(poolTier, accountUid, fn, onWaiter) {
    if (!pool) return fn(undefined);
    const handle = pool.acquire({
      kind: 'image',
      category: 'cover',
      tier: poolTier,
      accountUid: accountUid ?? null,
      batchCount: 0,
    });
    // 无合格端口（或无匹配账号可用端口）时立即取消排队转退避，绝不占死调度槽阻塞本地封面；
    // 有合格端口但短时满槽时保留在端口池原生高优先级排队，不把可见任务降级退避（F02）。
    if (handle.hasEligible === false) {
      handle.cancel?.();
      Promise.resolve(handle.wait).catch(() => {});
      return { ok: false, outcome: 'no_eligible_port' };
    }
    onWaiter?.((tier) => handle.setTier?.(tier));
    const grant = await handle.wait;
    try {
      return await fn({ kind: 'port', port: grant.port });
    } finally {
      grant.release();
    }
  }

  async function resizeInside(bytes) {
    const out = await sharp(bytes)
      .rotate()
      .resize(maxCoverPx, maxCoverPx, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    return { bytes: out, contentType: 'image/webp' };
  }

  async function normalizeRemoteCover(bytes) {
    if (isAnimatable({ bytes })) {
      return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
    }
    const meta = await decodeProbe(bytes);
    if (meta.width > maxCoverPx || meta.height > maxCoverPx) {
      return { ok: true, ...(await resizeInside(bytes)) };
    }
    return { ok: true, bytes: Buffer.from(bytes), contentType: meta.contentType };
  }

  async function resolveRemoteCoverUrl(row, pageKey, egress) {
    const client = clients(row.source);
    if (row.source === 'P') {
      const s = session('P');
      if (!s?.cookies) return { url: null, accountUid: null };
      const res = await client.fetchIllustPages(row.sourcePid, { cookies: s.cookies, egress });
      if (!res.ok) return { url: null, outcome: res.outcome, accountUid: s.accountUid ?? null };
      const page = res.pages[pageIndexOf(pageKey) ?? 0];
      // F05：P 站封面单一权威＝pixiv.js 产出的 coverUrl；绝不回退到可能包含禁用 1:1 裁切图的 originUrl。
      return { url: page?.coverUrl ?? null, accountUid: s.accountUid ?? null };
    }
    const res = await client.fetchPosts({ tags: `id:${row.sourcePid}`, limit: 1 });
    if (!res.ok) return { url: null, outcome: res.outcome, accountUid: null };
    const work = res.works[0];
    return { url: work?.coverUrl ?? work?.fileUrl ?? null, accountUid: null };
  }

  async function fetchFromRemote(facts, poolTier, onWaiter) {
    const display = displaySourceOf(facts.versions, priority.pick);
    const seen = new Set();
    const candidates = [];
    for (const row of facts.versions) {
      if (row.status === 'unavailable_confirmed' || seen.has(row.source)) continue;
      seen.add(row.source);
      candidates.push(row);
    }
    const ordered = candidates.filter((r) => r.source === display).concat(candidates.filter((r) => r.source !== display));
    if (ordered.length === 0) return { ok: false, reason: 'no_source', retryable: false };

    let failure = null;
    for (const row of ordered) {
      if (failure !== null) {
        if (!isTemporaryOutcome(failure.outcome)) break;
        if (!previewFallbackPermitted(failure.row, row)) continue;
      }
      const pSession = row.source === 'P' ? session('P') : null;
      if (row.source === 'P' && !pSession?.cookies) continue;
      const attemptFn = async (egress) => {
        const resolved = await resolveRemoteCoverUrl(row, facts.pageKey, egress);
        if (resolved.url == null) {
          return { ok: false, outcome: resolved.outcome ?? 'no_source', skipFailure: resolved.outcome == null };
        }
        const fetched = await fetchRemote(resolved.url, {
          binary: true,
          timeoutMs: IMAGE_TIMEOUT_MS,
          headers: imageRequestHeaders({ platform: row.source, clients }),
          egress,
        });
        const outcome = outcomeFromResponse(fetched);
        if (outcome !== 'ok') return { ok: false, outcome };
        try {
          return await normalizeRemoteCover(fetched.body);
        } catch {
          return { ok: false, outcome: 'read_failed' };
        }
      };
      const attempt = row.source === 'P'
        ? await withPool(poolTier, pSession.accountUid ?? null, attemptFn, onWaiter)
        : await attemptFn(undefined);
      if (attempt.ok) return attempt;
      if (attempt.retryable === false) {
        return { ok: false, reason: attempt.reason ?? 'cover_unavailable', retryable: false };
      }
      if (!attempt.skipFailure) failure = { row, outcome: attempt.outcome };
    }
    return {
      ok: false,
      reason: 'cover_unavailable',
      retryable: failure == null || isTemporaryOutcome(failure.outcome),
    };
  }

  async function fetchCover(facts, poolTier, onWaiter) {
    if (facts.relPath != null) {
      let localBytes = null;
      try {
        localBytes = readBytes(facts.relPath);
      } catch {
        localBytes = null;
      }
      if (localBytes != null) {
        if (isAnimatable({ bytes: localBytes })) {
          return { ok: false, reason: ANIMATABLE_EXCLUDED, retryable: false };
        }
        try {
          await decodeProbe(localBytes);
          return { ok: true, ...(await resizeInside(localBytes)) };
        } catch {
          // 本地原图缺失、不可解码或损坏：回退远端获取（742）
        }
      }
    }
    return fetchFromRemote(facts, poolTier, onWaiter);
  }

  return { fetchCover };
}
