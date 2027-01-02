// B05 M4 高清取图唯一实现（方案 §5.2；seq 691/693/694/695/702/703/704/705/706 ＋ B05-R2）：
// 候选顺序 ① 本地文件（702 优先）→ ② 展示来源行 → ③ 其他同页行（仅临时失败＋同页许可）。
// 判定全部复用既有单点：展示来源＝waterfall/display-source.js#displaySourceOf（不自写 isValid／图片来源优先级）、
// 跨源回退许可＝platform/failure.js#previewFallbackPermitted、故障分类＝同文件 classifyOutcome；
// URL 解析只经适配器既有方法（库内无图像 URL 事实，不拼域名）；字节只经 platform/http-get 出网。
// 不写库、不写盘、不改正式选源（priority 只读，703/§5.1）。

import { pageIndexOf } from '../platform/page-key.js';
import { classifyOutcome, outcomeFromResponse, previewFallbackPermitted } from '../platform/failure.js';
import { imageRequestHeaders } from '../platform/image-headers.js';
import { displaySourceOf, isUsableSource } from '../waterfall/display-source.js';
import { httpGet } from '../platform/http-get.js';
import { decodeProbe, ANIMATABLE_EXCLUDED, DECODER_UNAVAILABLE } from '../image/format.js';

const IMAGE_TIMEOUT_MS = 20000;
// A progressing Y/D image may outlive one idle window. Share the budget across sources.
const SITE_BUDGET_MS = 50000;

// 非白名单/未知 outcome 固定在调用点语义：非临时、不回退、不 500（不复制 failure.js 的 TEMPORARY 集合）。
function isTemporaryOutcome(outcome) {
  try {
    return classifyOutcome(outcome) === 'temporary';
  } catch {
    return false;
  }
}

// 授权作用域在请求边界采样一次（P:uid），详情入队与出网都只消费它，不重读当前会话（F-07）。
function accountUidOfScope(scope) {
  if (typeof scope !== 'string' || !scope.startsWith('P:')) return null;
  const uid = scope.slice(2);
  return uid === '' ? null : uid;
}

// 同一请求的授权键与实际凭据只在此成形一次：显式作用域（含空串）以作用域为准，
// 空串＝当时无 P 登录（不得回读会话）；缺省作用域才在本次取图边界采样一次会话。
function authorizationAtBoundary(scope, session, sampleCredential) {
  if (scope === undefined || scope === null) {
    const current = session('P');
    return {
      authorized: Boolean(current?.cookies),
      accountUid: current?.accountUid ?? null,
      cookies: current?.cookies ?? null,
    };
  }
  const accountUid = accountUidOfScope(scope);
  if (accountUid == null) return { authorized: false, accountUid: null, cookies: null };
  // 有端口池时凭据由授予口提供；无池装配（纯函数/测试）才在此入口采样一次同账号会话。
  if (!sampleCredential) return { authorized: true, accountUid, cookies: null };
  const current = session('P');
  const matched = current?.cookies && current.accountUid === accountUid;
  return { authorized: Boolean(matched), accountUid, cookies: matched ? current.cookies : null };
}

// 本地与远端共用的完整性结果策略（F-06）：动画排除、解码器不可用（可取字节但不入缓存）、
// 坏字节三类只在这里判定；调用方只提供 origin/source 身份。
async function integrityOf(bytes, { origin, source }) {
  try {
    const meta = await decodeProbe(bytes, { full: true });
    return { ok: true, body: bytes, contentType: meta.contentType, origin, source };
  } catch (error) {
    if (error.code === ANIMATABLE_EXCLUDED) {
      return { ok: false, reason: 'animatable_excluded', retryable: false };
    }
    // 运行期无对应解码器：格式已知但无法完整校验——可返回原字节，但不得当作已校验缓存。
    if (error.code === DECODER_UNAVAILABLE) {
      return {
        ok: true, body: bytes, contentType: error.contentType, origin, source, cacheable: false,
      };
    }
    return { ok: false, reason: 'fetch_failed', outcome: 'invalid_image_bytes' };
  }
}

// 通道/池的失败结果携带内层原因：动画排除、不可解码、skipFailure 不得在包装层丢失（F-06）。
function failureOf(result) {
  const inner = result?.result ?? {};
  const outcome = inner.outcome ?? result?.outcome;
  return {
    ok: false,
    ...(inner.reason ? { reason: inner.reason } : {}),
    ...(outcome ? { outcome } : {}),
    ...(inner.retryable === false ? { retryable: false } : {}),
    ...(inner.skipFailure ? { skipFailure: true } : {}),
    ...((inner.retryAfter ?? result?.retryAfter)
      ? { retryAfter: inner.retryAfter ?? result?.retryAfter }
      : {}),
  };
}

export function createHdFetcher({
  factsOf, priority, clients, session, readBytes,
  pool = null, detailChannel = null, runSite = (source, request) => request(),
}) {
  // 单作品重查（URL 形状知识只在适配器）：解析为空＝该候选不可用，不构造 URL、不猜扩展名。
  async function resolveUrl(row, pageKey, egress, cookies, auth) {
    const client = clients(row.source);
    if (row.source === 'P') {
      // 已验端口 Cookie 是出网凭据；无池路径才用边界采样到的会话 Cookie。
      const actual = cookies ?? auth.cookies;
      if (!auth.authorized || !actual) return { url: null }; // 无授权：该候选不可用（不冒用他账号）
      const res = await client.fetchIllustPages(row.sourcePid, { cookies: actual, egress });
      if (!res.ok) return { url: null, outcome: res.outcome, retryAfter: res.retryAfter };
      // 页身份必须对齐：pages 缺目标页（或库内页数多于本次返回）即候选不可用，
      // 不拿 p0 顶替（缺省单页 pageKey 为空时索引本就是 0）。
      const page = res.pages[pageIndexOf(pageKey) ?? 0];
      return { url: page?.originUrl ?? null };
    }
    const res = await client.fetchPosts({ tags: `id:${row.sourcePid}`, limit: 1, egress });
    if (!res.ok) return { url: null, outcome: res.outcome, retryAfter: res.retryAfter };
    return { url: res.works[0]?.fileUrl ?? null };
  }

  // 单候选行在给定出口上的完整取图（解析 URL + 取字节）。出口可为 undefined（Y/D 直连）。
  async function fetchOnEgress(egress, row, pageKey, { cookies, auth, imageRecorder, deadline }) {
    const resolved = await resolveUrl(row, pageKey, egress, cookies, auth);
    if (resolved.url == null) {
      return {
        ok: false,
        outcome: resolved.outcome ?? 'no_source',
        ...(resolved.retryAfter ? { retryAfter: resolved.retryAfter } : {}),
        skipFailure: resolved.outcome == null,
      };
    }
    if (row.source === 'P' && egress) {
      egress = { ...egress, recorder: imageRecorder, ...(egress.tier === 'prefetch' && { source: 'P' }) };
    }
    const remaining = deadline == null ? IMAGE_TIMEOUT_MS : deadline - Date.now();
    if (remaining <= 0) return { ok: false, outcome: 'timeout' };
    const fetched = await httpGet(resolved.url, {
      binary: true,
      timeoutMs: remaining,
      idleTimeoutMs: deadline == null ? undefined : IMAGE_TIMEOUT_MS,
      headers: imageRequestHeaders({ platform: row.source, clients }),
      egress,
    });
    // 问题：Bluesky 等站点原图接口会 307 跳转到对象存储/CDN 域名，默认 verifyEndpoint=true 会误判 wrong_endpoint 导致高清预览 100% 失败；
    // 图片取件关闭端点一致校验，非图片/登录页跳转仍由后续 integrityOf 完整解码拦截。
    const outcome = outcomeFromResponse(fetched, { verifyEndpoint: false });
    if (outcome !== 'ok') {
      const retryAfter = fetched.headers?.retryAfter;
      return { ok: false, outcome, ...(retryAfter ? { retryAfter } : {}) };
    }
    // 完整缓存只收可完整解码的静态图像；只有签名的半截字节、text/plain 等一律不入缓存。
    // ugoira ZIP 等容器由同一解码探测给出 animatable_excluded（415），不得降级成通用坏字节。
    return integrityOf(fetched.body, { origin: 'remote', source: row.source });
  }

  function pixivRequest(row, pageKey, ctx) {
    return (egress, _port, cookies, imageRecorder) => {
      const route = egress && { ...egress, get tier() { return ctx.tierOf(); } };
      return fetchOnEgress(route, row, pageKey, { cookies, auth: ctx.auth, imageRecorder });
    };
  }

  async function fetchViaPool(row, pageKey, ctx) {
    if (!ctx.auth.authorized) return { ok: false, outcome: 'no_authorization', skipFailure: true };
    if (pool == null) return fetchOnEgress(undefined, row, pageKey, ctx);
    const task = {
      kind: 'image', category: 'preview', get tier() { return ctx.tierOf(); },
      accountUid: ctx.auth.accountUid, batch: ctx.tierOf() === 'prefetch', batchCount: 0,
    };
    const result = await pool.run(task, pixivRequest(row, pageKey, ctx));
    return result.ok ? result.result : failureOf(result);
  }

  // 未注入详情通道时退回共享池，保持纯函数测试与无池装配可用。
  async function fetchViaDetail(row, pageKey, ctx) {
    if (!ctx.auth.authorized) return { ok: false, outcome: 'no_authorization', skipFailure: true };
    if (detailChannel == null) return fetchViaPool(row, pageKey, ctx);
    const task = {
      accountUid: ctx.auth.accountUid, get tier() { return ctx.tierOf(); },
    };
    const result = await detailChannel.run(task, pixivRequest(row, pageKey, ctx), ctx.report);
    return result.ok ? result.result : failureOf(result);
  }

  function orderedCandidates(facts) {
    const display = displaySourceOf(facts.versions, priority.pick);
    const seen = new Set();
    const candidates = [];
    for (const row of facts.versions) {
      if (!isUsableSource(row) || seen.has(row.source)) continue;
      seen.add(row.source);
      candidates.push(row);
    }
    // 展示来源排首位（图片来源优先级 判定只在 displaySourceOf，本文件不重排优先级规则）。
    return candidates
      .filter((r) => r.source === display)
      .concat(candidates.filter((r) => r.source !== display));
  }

  async function fetchThrough(loader, tierOf, { workId, pageKey = null, scope = null, report = null, localOnly = false }) {
    const deadline = Date.now() + SITE_BUDGET_MS;
    const facts = factsOf(workId, pageKey);
    if (!facts) return { ok: false, reason: 'not_found' };
    // ① 本地已有当前版可用原图（702）：直接读盘，不触上游。
    // relPath 只由 factsOf（waterfall/repository.js#previewFacts → selectCardFile.localPath）给出：
    // 本文件不另判版本、不拿旧版文件充当当前版（二审 r6 根因 1）。
    if (facts.relPath != null) {
      let bytes;
      try {
        bytes = await readBytes(facts.relPath);
      } catch {
        return { ok: false, reason: 'fetch_failed', outcome: 'read_failed' }; // 盘上已不在：如实失败
      }
      return integrityOf(bytes, { origin: 'local', source: null });
    }
    if (localOnly) return { ok: false, reason: 'not_found' };
    const ordered = orderedCandidates(facts);
    if (ordered.length === 0) return { ok: false, reason: 'no_source' };
    // 授权事实在本次取图入口一次成形；下游（入队键、选口、出网凭据）只消费它。
    // 只有存在 P 候选时才解析，非 P 来源不读当前会话。
    const auth = ordered.some((row) => row.source === 'P')
      ? authorizationAtBoundary(scope, session, pool == null)
      : null;

    let failure = null; // 最近一次失败 { row, outcome }（③ 的准入判据）
    for (const row of ordered) {
      if (failure !== null) {
        if (!isTemporaryOutcome(failure.outcome)) break;
        if (!previewFallbackPermitted(failure.row, row)) continue;
      }
      const attempt = row.source === 'P'
        ? await loader(row, facts.pageKey, { auth, report, tierOf })
        : await runSite(row.source, route => {
          if (Date.now() >= deadline) return { ok: false, outcome: 'timeout' };
          report?.({ phase: 'fetching', source: row.source });
          return fetchOnEgress(route, row, facts.pageKey, { deadline });
        }, 'preview', undefined, {
          tierOf, onQueued: park => report?.({ phase: 'admission', park, position: null }),
        });
      if (attempt.ok) return attempt;
      if (attempt.retryable === false) {
        return {
          ok: false,
          reason: attempt.reason ?? 'fetch_failed',
          ...(attempt.retryAfter ? { retryAfter: attempt.retryAfter } : {}),
        };
      }
      if (!attempt.skipFailure) {
        failure = { row, outcome: attempt.outcome ?? 'no_source', retryAfter: attempt.retryAfter };
      }
    }
    if (failure !== null) {
      return {
        ok: false,
        reason: 'fetch_failed',
        outcome: failure.outcome,
        ...(failure.retryAfter ? { retryAfter: failure.retryAfter } : {}),
      };
    }
    return { ok: false, reason: 'no_source' };
  }

  function fetchPreview(args, tierOf = () => 'detail') {
    return fetchThrough(fetchViaDetail, tierOf, args);
  }

  function fetchPrefetch(args, tierOf = () => 'prefetch') {
    return fetchThrough(fetchViaPool, tierOf, args);
  }

  return { fetchPreview, fetchPrefetch };
}
