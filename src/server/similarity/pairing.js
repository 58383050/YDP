// B05 M5 页级配对规则唯一实现（GM-015/302）：无序页对规范化、必要页对集合与配对计划。
// 页身份＝{ workId, pageKey }（pageKey null＝单页卡）；只排除左右同一页身份的对，
// 同 workId 不同 pageKey 不排除（新图互配按页）。纯函数，不触 DB／封面。
// 页身份编码唯一权威＝clusterKey（cluster.js），本文件只组合，不另拼一套。

import { clusterKey } from './cluster.js';

function pageIdOf(page) {
  return { workId: page.workId, pageKey: page.pageKey ?? null };
}

function samePage(a, b) {
  return a.workId === b.workId && a.pageKey === b.pageKey;
}

function pairKeyOf(left, right) {
  return `${clusterKey(left)}|${clusterKey(right)}`;
}

// 页对的唯一键表示：两端先经 normalizePair 定序，再取 pairKeyOf（已完成事实与待办对共用）。
// 自配对（两端同一页身份）没有键，返回 null——调用方据此丢弃该对，不另造兜底键。
export function canonicalPairKey({ workId, pageKey, peerWorkId, peerPageKey }) {
  const normalized = normalizePair({ workId, pageKey, peerWorkId, peerPageKey });
  return normalized ? pairKeyOf(normalized.leftPage, normalized.rightPage) : null;
}

export function normalizePair({ workId, pageKey, peerWorkId, peerPageKey }) {
  const left = pageIdOf({ workId, pageKey });
  const right = pageIdOf({ workId: peerWorkId, pageKey: peerPageKey });
  if (samePage(left, right)) return null;
  if (pairKeyOf(left, right) < pairKeyOf(right, left)) return { leftPage: left, rightPage: right };
  return { leftPage: right, rightPage: left };
}

export function* iterateNecessaryPairs({ requiredPages, peerPages }) {
  const seen = new Set();
  const peers = [...peerPages, ...requiredPages];
  for (const left of requiredPages) {
    for (const right of peers) {
      const normalized = normalizePair({ workId: left.workId, pageKey: left.pageKey,
        peerWorkId: right.workId, peerPageKey: right.pageKey });
      if (!normalized) continue;
      const { leftPage, rightPage } = normalized;
      const key = pairKeyOf(leftPage, rightPage);
      if (seen.has(key)) continue;
      seen.add(key);
      yield { workId: leftPage.workId, pageKey: leftPage.pageKey,
        peerWorkId: rightPage.workId, peerPageKey: rightPage.pageKey };
    }
  }
}

export function necessaryPairs(input) {
  return Array.from(iterateNecessaryPairs(input));
}

function factOf(fact) {
  return {
    workId: fact.workId,
    pageKey: fact.pageKey ?? null,
    peerWorkId: fact.peerWorkId,
    peerPageKey: fact.peerPageKey ?? null,
    pairResult: fact.pairResult,
    pairState: fact.pairState,
    pairOrigin: fact.pairOrigin,
  };
}

export function planPairs({ cards, previousFacts, skipped }) {
  const completed = previousFacts
    .filter((fact) => fact.pairState === 'completed')
    .map(factOf);
  const completedKeys = new Set(completed.map(canonicalPairKey).filter(Boolean));
  const memberPageKeys = new Set(cards.map((card) => clusterKey(pageIdOf(card))));
  const required = cards.filter((card) => card.qualifiedNew === 1).map(pageIdOf);
  const members = cards.map(pageIdOf);
  const pending = necessaryPairs({ requiredPages: required, peerPages: members })
    .filter((pair) => {
      const key = canonicalPairKey(pair);
      return !completedKeys.has(key) && !skipped?.has(key);
    });
  const reused = [];
  for (const fact of completed) {
    if (memberPageKeys.has(clusterKey(pageIdOf(fact))) && memberPageKeys.has(clusterKey({ workId: fact.peerWorkId, pageKey: fact.peerPageKey }))) reused.push(fact);
  }
  return { reused, pending };
}
