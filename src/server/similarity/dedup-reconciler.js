// 第二级强同图复核编排器：
// 1. 仅针对第一级 similarity_pair='match' 且尚未在 work_dedup_pair 落账的候选对运行；
// 2. 严格守住同平台红线：读取两页可用平台集，存在任何重叠即直接跳过（零解码开销，绝不写 strong_dup）；
// 3. 跨不同平台候选对经 verifyStrongDuplicate（Rust strong.node）复核，落账 strong_dup / not_dup；
// 4. 分批让出事件循环，不阻塞主线程交互。
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { createVersions } from '../platform/works/versions.js';
import { platformsDisjoint, usablePlatformsOf } from './dedup-sets.js';
import { verifyStrongDuplicate } from './strong-duplicate.js';

export function createStrongDedupReconciler({ db, dedupStore, factsOf, verify = verifyStrongDuplicate }) {
  const versions = createVersions(db);
  const sourcesStmt = db.prepare('SELECT source, source_pid AS sourcePid, status FROM work_source WHERE work_id = ?');

  function platformsOfPage(workId, pageKey, cache) {
    const key = `${workId}|${pageKey ?? ''}`;
    if (cache?.has(key)) return cache.get(key);
    const sources = sourcesStmt.all(workId);
    const rows = versions.versionRows(workId);
    const normPage = pageKey == null || pageKey === '' ? null : String(pageKey);
    const matched = rows.filter((row) => (row.pageKey ?? null) === normPage);
    const scopedSources = matched.length > 0
      ? sources.filter((s) => matched.some((m) => m.source === s.source && String(m.sourcePid) === String(s.sourcePid)))
      : sources;
    const platforms = usablePlatformsOf(scopedSources.length > 0 ? scopedSources : sources);
    cache?.set(key, platforms);
    return platforms;
  }

  async function verifyPair(pair, covers, { artistId, platformCache = null } = {}) {
    if (!covers || covers.length < 2 || !covers[0] || !covers[1]) return null;
    if (dedupStore.getDecision(pair)) return null;
    const pA = platformsOfPage(pair.workId, pair.pageKey, platformCache);
    const pB = platformsOfPage(pair.peerWorkId, pair.peerPageKey, platformCache);
    // 同平台内部绝不走非 MD5 强同图自动合并。
    if (!platformsDisjoint(pA, pB)) return null;
    const verdict = await verify(covers[0], covers[1]);
    const decision = verdict.strong ? 'strong_dup' : 'not_dup';
    dedupStore.saveDecision({
      artistId,
      workId: pair.workId,
      pageKey: pair.pageKey ?? null,
      peerWorkId: pair.peerWorkId,
      peerPageKey: pair.peerPageKey ?? null,
      decision,
      basis: 'strong_visual_v1',
      metrics: { score: verdict.score, ...verdict.metrics },
    });
    return decision;
  }

  async function reconcileArtist(artistId) {
    if (!factsOf) return 0;
    const pending = dedupStore.listPendingMatchPairs(artistId);
    if (pending.length === 0) return 0;
    const platformCache = new Map();
    const coverCache = new Map();
    let verified = 0;
    for (const pair of pending) {
      const pA = platformsOfPage(pair.workId, pair.pageKey, platformCache);
      const pB = platformsOfPage(pair.peerWorkId, pair.peerPageKey, platformCache);
      if (!platformsDisjoint(pA, pB)) continue;
      let facts;
      try {
        facts = await factsOf(pair, coverCache);
      } catch {
        continue;
      }
      if (!facts || facts[0]?.coverState !== 'available' || facts[1]?.coverState !== 'available') continue;
      try {
        await verifyPair(pair, [facts[0].cover, facts[1].cover], { artistId, platformCache });
        verified += 1;
      } catch {
        // 封面解码异常不中断其余候选对复核。
      }
      if (verified % 8 === 0) await yieldTurn();
    }
    return verified;
  }

  return { verifyPair, reconcileArtist, platformsOfPage };
}
