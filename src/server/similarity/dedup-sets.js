// 「图片大集合」页级连通分量与严格同平台边界唯一权威实现。
// 瀑布流展示折叠（waterfall/publications.js、filter.js）与下载去重（download/domain.js）
// 共用本模块，禁止各自维护第二套去重集合或平台边界判定。
import { clusterKey } from './cluster.js';
import { isUsableSource } from '../waterfall/display-source.js';

export function platformsDisjoint(setA, setB) {
  if (!setA || !setB || setA.size === 0 || setB.size === 0) return false;
  for (const item of setA) {
    if (setB.has(item)) return false;
  }
  return true;
}

export function usablePlatformsOf(sources) {
  const platforms = new Set();
  for (const row of sources ?? []) {
    if (isUsableSource(row) && row.source) platforms.add(row.source);
  }
  return platforms;
}

export function canAutoMergeStrongDup(sourcesA, sourcesB) {
  return platformsDisjoint(usablePlatformsOf(sourcesA), usablePlatformsOf(sourcesB));
}

function edgeKey(a, b) {
  return a <= b ? `${a}\0${b}` : `${b}\0${a}`;
}

function scoreOfLink(link) {
  if (typeof link.score === 'number') return link.score;
  if (!link.metricsJson) return 0;
  try {
    const parsed = JSON.parse(link.metricsJson);
    return typeof parsed?.score === 'number' ? parsed.score : 0;
  } catch {
    return 0;
  }
}

export function buildDedupComponents({ keys, platformsOf, links = [], exactTokensOf = () => [] }) {
  const known = new Set(keys);
  const byKey = new Map();
  const groupPlatforms = new Map();

  function ensure(key) {
    let group = byKey.get(key);
    if (group) return group;
    group = new Set([key]);
    byKey.set(key, group);
    groupPlatforms.set(group, new Set(platformsOf(key)));
    return group;
  }

  function join(a, b) {
    let ga = ensure(a);
    let gb = ensure(b);
    if (ga === gb) return;
    if (gb.size > ga.size) [ga, gb] = [gb, ga];
    const pa = groupPlatforms.get(ga);
    const pb = groupPlatforms.get(gb);
    for (const item of gb) {
      ga.add(item);
      byKey.set(item, ga);
    }
    for (const p of pb) pa.add(p);
    groupPlatforms.delete(gb);
  }

  const separated = new Set();
  const manualMerged = [];
  const md5Links = [];
  const strongLinks = [];

  for (const link of links) {
    const a = clusterKey({ workId: link.workId, pageKey: link.pageKey });
    const b = clusterKey({ workId: link.peerWorkId, pageKey: link.peerPageKey });
    if (!known.has(a) || !known.has(b) || a === b) continue;
    if (link.decision === 'manual_separated') separated.add(edgeKey(a, b));
    else if (link.decision === 'manual_merged') manualMerged.push([a, b]);
    else if (link.decision === 'md5_equal') md5Links.push([a, b]);
    else if (link.decision === 'strong_dup') strongLinks.push({ a, b, score: scoreOfLink(link), order: edgeKey(a, b) });
  }

  // 1. 人工确认合并（可跨/同平台，高于自动判定）。
  for (const [a, b] of manualMerged) join(a, b);

  // 2. 精确 MD5 一致（含同平台字节全等与一手站回填对碰）。
  const tokenIndex = new Map();
  for (const key of keys) {
    for (const token of exactTokensOf(key)) {
      if (!token) continue;
      if (tokenIndex.has(token)) join(tokenIndex.get(token), key);
      else tokenIndex.set(token, key);
    }
  }
  for (const [a, b] of md5Links) join(a, b);

  // 3. 跨不同平台强同图自动合并：按置信度降序贪心归并，严格守住同平台（含传递）不合并红线。
  strongLinks.sort((x, y) => (y.score - x.score) || x.order.localeCompare(y.order));
  for (const { a, b } of strongLinks) {
    if (separated.has(edgeKey(a, b))) continue;
    const ga = ensure(a);
    const gb = ensure(b);
    if (ga === gb) continue;
    let blocked = false;
    for (const x of ga) {
      for (const y of gb) {
        if (separated.has(edgeKey(x, y))) {
          blocked = true;
          break;
        }
      }
      if (blocked) break;
    }
    if (blocked) continue;
    if (!platformsDisjoint(groupPlatforms.get(ga), groupPlatforms.get(gb))) continue;
    join(a, b);
  }

  return {
    groups: () => new Set(byKey.values()),
    componentOf: (key) => byKey.get(key) ?? null,
  };
}
