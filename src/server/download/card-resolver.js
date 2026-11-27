// 卡片身份 → 原始 URL（708/717/738）：只经瀑布流读面与平台适配器既有方法解析，
// 不自造 URL、不猜扩展名；解析不到即返回 null，由下载域如实回执不可准入。
// 1066：解析不到有三种，不得混为一谈——①临时失败（429/5xx/超时/登录态）只说明「现在取不到」，
// ②200 空响应只说明「这次没给条目」，两者都须等同一正式源（换站会把未确认的空白写成跨站改写）；
// ③来源确认失效才按有效源顺序换下一站。
// 判定沿用平台既有分类器（failure.classifyOutcome），本文件不另立一套故障表。
import { displaySourceOf } from '../waterfall/display-source.js';
import { classifyOutcome } from '../platform/failure.js';
import { pageIndexOf } from '../platform/page-key.js';

// 适配器失败的观测名 → 是否只是「暂时取不到」。未知观测名按暂时处理：宁可不换站，
// 也不在证据不足时改写归属（换源不可逆，等待可逆）。
function isTransientOutcome(outcome) {
  if (outcome == null) return false;
  try {
    return classifyOutcome(outcome) === 'temporary';
  } catch {
    return true;
  }
}

// 连接失败与超时＝网络到不了来源（G27「无网络时」）；限流、授权、5xx 与登录缺失与断网无关。
const OFFLINE_OUTCOMES = new Set(['connection', 'timeout']);

function failedAs(outcome) {
  if (!isTransientOutcome(outcome)) return 'gone';
  return OFFLINE_OUTCOMES.has(outcome) ? 'offline' : 'deferred';
}

export function createCardResolver({ cardOf, priority, clients, session, artistNameOf, versionIdOf = () => null, versionIdOfResponse = null }) {
  // 1066：版本候选与原始尺寸必须来自适配器既有解析面；缺失即如实为 null，不伪造。
  // 返回 'offline'／'deferred'（临时失败，停在原来源）| 'empty'（200 无条目，无下架证据，同样停在
  // 原来源）| 'gone'（该来源确认无此作品，换下一站）| {choice}（正常）。
  async function choiceOf(row, pageKey, versionIdOfResponse) {
    const client = clients(row.source);
    if (row.source === 'P') {
      const s = session('P');
      // 登录态缺失＝临时取不到（failure.classifyOutcome 的 requires_login 口径），
      // 不是「该源无候选」：停在原来源等同一源恢复，绝不落到下一站取图。
      if (!s?.cookies) return 'deferred';
      const res = await client.fetchIllustPages(row.sourcePid, { cookies: s.cookies });
      if (!res.ok) return failedAs(res.outcome);
      // 200 而 pages 为空（或该页无原图地址）＝这一次没给条目，不构成下架证据。
      if (!Array.isArray(res.pages) || res.pages.length === 0) return 'empty';
      const page = res.pages[pageIndexOf(pageKey) ?? 0];
      if (!page?.originUrl) return 'empty';
      return {
        choice: {
          url: page.originUrl,
          versionId: versionIdOfResponse?.({
            source: row.source,
            sourcePid: row.sourcePid,
            pageKey,
            width: page.width,
            height: page.height,
          }),
          originalSize: null,
          candidates: [],
          contentKey: null,
        },
      };
    }
    const res = await client.fetchPosts({ tags: `id:${row.sourcePid}`, limit: 1 });
    if (!res.ok) return failedAs(res.outcome);
    if (!Array.isArray(res.works) || res.works.length === 0) return 'empty';
    const work = res.works[0];
    if (!work?.fileUrl) return 'empty';
    const officialTags = Array.isArray(work.tags)
      ? work.tags.filter((tag) => typeof tag === 'string' && tag.trim() !== '')
      : null;
    const original = {
      type: 'original',
      url: work.fileUrl,
      size: work.fileSize ?? null,
      width: work.width ?? null,
      height: work.height ?? null,
      contentKey: work.contentKey ?? null,
    };
    return {
      choice: {
        url: original.url,
        originalSize: original.size,
        candidates: [original, ...(Array.isArray(work.variants) ? work.variants : [])],
        contentKey: original.contentKey,
        tags: officialTags,
      },
    };
  }

  return async function resolveCard(card) {
    if (!Number.isInteger(card?.workId) || card.workId <= 0) return null;
    const key = card.pageKey == null || card.pageKey === '' ? null : String(card.pageKey);
    const found = cardOf(card.workId, key);
    if (!found) return null;
    const artistName = artistNameOf(found.artistId);
    if (artistName == null) return null;
    const usable = found.sources.filter((row) => row.status !== 'unavailable_confirmed');
    const ordered = [];
    const remaining = [...usable];
    while (remaining.length > 0) {
      const nextSource = displaySourceOf(remaining, priority.pick);
      if (!nextSource) {
        ordered.push(...remaining);
        break;
      }
      const idx = remaining.findIndex((row) => row.source === nextSource);
      ordered.push(remaining.splice(idx, 1)[0]);
    }
    for (const row of ordered) {
      const versionId = versionIdOf({
        workId: card.workId,
        source: row.source,
        sourcePid: row.sourcePid,
        pageKey: key,
      });
      const outcome = await choiceOf(
        row,
        key,
        versionIdOfResponse
          ? (response) => versionIdOfResponse({ workId: card.workId, ...response })
          : null,
      );
      if (outcome === 'offline') return { deferred: true, offline: true };
      if (outcome === 'deferred' || outcome === 'empty') return { deferred: true };
      if (outcome === 'gone') continue;
      const choice = outcome.choice;
      return {
        artistId: found.artistId,
        artistName,
        sourcePid: row.sourcePid,
        url: choice.url,
        tags: choice.tags ?? found.tags,
        originalSize: choice.originalSize,
        candidates: choice.candidates,
        contentKey: choice.contentKey ?? null,
        versionId: choice.versionId ?? versionId,
      };
    }
    return null;
  };
}
