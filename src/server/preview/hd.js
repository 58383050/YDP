// B05 M4 高清取图唯一实现（方案 §5.2；seq 691/693/694/695/702/703/704/705/706 ＋ B05-R2）：
// 候选顺序 ① 本地文件（702 优先）→ ② 展示来源行 → ③ 其他同页行（仅临时失败＋同页许可）。
// 判定全部复用既有单点：展示来源＝waterfall/display-source.js#displaySourceOf（不自写 isValid／P>Y>D）、
// 跨源回退许可＝platform/failure.js#previewFallbackPermitted、故障分类＝同文件 classifyOutcome；
// URL 解析只经适配器既有方法（库内无图像 URL 事实，不拼域名）；字节只经 platform/http-get 出网。
// 不写库、不写盘、不改正式选源（priority 只读，703/§5.1）。

import { pageIndexOf } from '../platform/page-key.js';
import { classifyOutcome, outcomeFromResponse, previewFallbackPermitted } from '../platform/failure.js';
import { imageRequestHeaders } from '../platform/image-headers.js';
import { displaySourceOf } from '../waterfall/display-source.js';
import { httpGet } from '../platform/http-get.js';
import { sniffContentType, isAnimatable } from '../image/format.js';

const IMAGE_TIMEOUT_MS = 20000;

// 非白名单/未知 outcome 固定在调用点语义：非临时、不回退、不 500（不复制 failure.js 的 TEMPORARY 集合）。
function isTemporaryOutcome(outcome) {
  try {
    return classifyOutcome(outcome) === 'temporary';
  } catch {
    return false;
  }
}

export function createHdFetcher({ factsOf, priority, clients, session, readBytes }) {
  // 单作品重查（URL 形状知识只在适配器）：解析为空＝该候选不可用，不构造 URL、不猜扩展名。
  async function resolveUrl(row, pageKey) {
    const client = clients(row.source);
    if (row.source === 'P') {
      const s = session('P');
      if (!s?.cookies) return { url: null }; // 无授权会话：该候选不可用（不冒用他账号）
      const res = await client.fetchIllustPages(row.sourcePid, { cookies: s.cookies });
      if (!res.ok) return { url: null, outcome: res.outcome };
      // 页身份必须对齐：pages 缺目标页（或库内页数多于本次返回）即候选不可用，
      // 不拿 p0 顶替（缺省单页 pageKey 为空时索引本就是 0）。
      const page = res.pages[pageIndexOf(pageKey) ?? 0];
      return { url: page?.originUrl ?? null };
    }
    const res = await client.fetchPosts({ tags: `id:${row.sourcePid}`, limit: 1 });
    if (!res.ok) return { url: null, outcome: res.outcome };
    return { url: res.works[0]?.fileUrl ?? null };
  }

  async function fetchPreview({ workId, pageKey = null }) {
    const facts = factsOf(workId, pageKey);
    if (!facts) return { ok: false, reason: 'not_found' };
    // ① 本地已有当前版可用原图（702）：直接读盘，不触上游。
    // relPath 只由 factsOf（waterfall/repository.js#previewFacts → selectCardFile.localPath）给出：
    // 本文件不另判版本、不拿旧版文件充当当前版（二审 r6 根因 1）。
    if (facts.relPath != null) {
      let bytes;
      try {
        bytes = readBytes(facts.relPath);
      } catch {
        return { ok: false, reason: 'fetch_failed', outcome: 'read_failed' }; // 盘上已不在：如实失败
      }
      const contentType = sniffContentType(bytes);
      if (isAnimatable({ bytes })) return { ok: false, reason: 'animatable_excluded' };
      return { ok: true, body: bytes, contentType, origin: 'local', source: null };
    }
    // ② 展示来源行 → ③ 其他同页行（去重按来源：同一来源多版本行等价，不重复取图）。
    const display = displaySourceOf(facts.versions, priority.pick);
    const seen = new Set();
    const candidates = [];
    for (const row of facts.versions) {
      if (row.status === 'unavailable_confirmed' || seen.has(row.source)) continue;
      seen.add(row.source);
      candidates.push(row);
    }
    // 展示来源排首位（P>Y>D 判定只在 displaySourceOf，本文件不重排优先级规则）。
    const ordered = candidates.filter((r) => r.source === display).concat(candidates.filter((r) => r.source !== display));
    if (ordered.length === 0) return { ok: false, reason: 'no_source' };

    let failure = null; // 最近一次失败 { row, outcome }（③ 的准入判据）
    for (const row of ordered) {
      if (failure !== null) {
        if (!isTemporaryOutcome(failure.outcome)) break;
        if (!previewFallbackPermitted(failure.row, row)) continue;
      }
      const resolved = await resolveUrl(row, facts.pageKey);
      if (resolved.url == null) {
        if (resolved.outcome != null) failure = { row, outcome: resolved.outcome };
        continue; // 解析为空＝候选不可用（不构造 URL），不记作失败
      }
      const fetched = await httpGet(resolved.url, {
        binary: true,
        timeoutMs: IMAGE_TIMEOUT_MS,
        headers: imageRequestHeaders({ platform: row.source, clients }),
      });
      const outcome = outcomeFromResponse(fetched);
      if (outcome !== 'ok') {
        failure = { row, outcome };
        continue;
      }
      const sniffed = sniffContentType(fetched.body);
      const contentType = sniffed !== 'application/octet-stream'
        ? sniffed
        : fetched.headers.contentType.split(';')[0] || 'application/octet-stream';
      if (isAnimatable({ bytes: fetched.body })) {
        return { ok: false, reason: 'animatable_excluded' };
      }
      return { ok: true, body: fetched.body, contentType, origin: 'remote', source: row.source };
    }
    if (failure !== null) return { ok: false, reason: 'fetch_failed', outcome: failure.outcome };
    return { ok: false, reason: 'no_source' };
  }

  return { fetchPreview };
}
