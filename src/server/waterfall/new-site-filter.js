// 「只看新站图」纯函数筛选器：种子集 S（未看新站图）→ 完整相似簇闭包 C(S)（含已下载原图穿透分辨率筛选）。
import { clusterKey } from '../similarity/cluster.js';
import { downloadFilterOf } from './filter.js';

export function applyNewSiteFilter({
  blacklist,
  sourceAdmitted,
  strict,
  groups = [],
  ackAtOf = () => 0,
  maxReleasedAt = null,
}) {
  const predicate = downloadFilterOf(strict);
  const poolByKey = new Map(blacklist.map((card) => [clusterKey(card), card]));
  const admittedByKey = new Map(sourceAdmitted.map((card) => [clusterKey(card), card]));

  const isUnreadNewSite = (card) => (
    card.initialSite === 1
    && card.firstReleasedAt != null
    && card.firstReleasedAt > (ackAtOf(card.artistId) ?? 0)
    && (maxReleasedAt == null || card.firstReleasedAt <= maxReleasedAt)
  );

  // 步骤 A：新站图种子集 S（遵循黑名单、分辨率筛选与当前下载模式，不受旧 DPY 边界隐藏）。
  const seedKeys = new Set();
  for (const card of sourceAdmitted) {
    if (!isUnreadNewSite(card)) continue;
    if (predicate && !predicate(card)) continue;
    seedKeys.add(clusterKey(card));
  }
  if (seedKeys.size === 0) return [];

  // 步骤 B：跨相似簇与本地重复组求完整连通闭包 C(S)。
  const adjacency = new Map();
  const link = (a, b) => {
    let list = adjacency.get(a);
    if (!list) {
      list = [];
      adjacency.set(a, list);
    }
    list.push(b);
  };
  for (const group of groups) {
    const valid = [];
    for (const member of group.members ?? []) {
      const key = clusterKey(member);
      if (poolByKey.has(key)) valid.push(key);
    }
    if (valid.length < 2) continue;
    const head = valid[0];
    for (let i = 1; i < valid.length; i += 1) {
      link(head, valid[i]);
      link(valid[i], head);
    }
  }

  const closureKeys = new Set(seedKeys);
  const queue = [...seedKeys];
  while (queue.length > 0) {
    const current = queue.pop();
    for (const neighbor of adjacency.get(current) ?? []) {
      if (closureKeys.has(neighbor)) continue;
      closureKeys.add(neighbor);
      queue.push(neighbor);
    }
  }

  // 步骤 C：按原池顺序产出闭包成员；同簇已下载原图（present=1 && owned=1）穿透分辨率筛选并标 localOriginal: true。
  const result = [];
  for (const card of blacklist) {
    const key = clusterKey(card);
    if (!closureKeys.has(key)) continue;
    if (seedKeys.has(key)) {
      result.push(admittedByKey.get(key));
      continue;
    }
    if (card.present === 1 && card.owned === 1) {
      result.push({ ...(admittedByKey.get(key) ?? card), localOriginal: true });
      continue;
    }
    if (admittedByKey.has(key)) {
      result.push(admittedByKey.get(key));
    }
  }
  return result;
}
