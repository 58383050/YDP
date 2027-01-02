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

export function* iterateNecessaryPairs(input) {
  yield* candidates(input);
}

function* candidates({ requiredPages, peerPages }, matrix) {
  const unique = pages => new Map(pages.map(page => [clusterKey(page), page]));
  const peers = unique([...peerPages, ...requiredPages]);
  const done = new Set();
  const rights = [...peers.values()];
  const keys = [...peers.keys()];
  const lefts = [...unique(requiredPages).values()];
  const stride = Math.ceil(rights.length / 32);
  const band = Math.max(1, Math.floor(65536 / rights.length));
  let resolved;
  for (const [i, left] of lefts.entries()) {
    if (matrix && i % band === 0) {
      if (i) yield null;
      resolved = matrix.project(lefts.slice(i, i + band), rights);
    }
    done.add(clusterKey(left));
    for (let j = 0; j < rights.length; j++) {
      if (resolved) {
        const word = resolved[(i % band) * stride + (j >>> 5)];
        if (word === 0xffffffff) {
          j |= 31;
          continue;
        }
        if (word & (1 << (j & 31))) continue;
      }
      if (done.has(keys[j])) continue;
      const right = rights[j];
      const { leftPage, rightPage } = normalizePair({ workId: left.workId, pageKey: left.pageKey,
        peerWorkId: right.workId, peerPageKey: right.pageKey });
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

function* pendingBatches(cards, completed, skipped, size, matrix) {
  const requiredPages = cards.filter(card => card.qualifiedNew === 1);
  if (!requiredPages.length) return;
  // 问题：原嵌套 Map 会把全量旧图×旧图历史对全量装入堆（大画师单轮 ~50MB），多轮并发触发 V8 Major GC 长时间停顿；
  // 改为仅按 requiredPages×peerPages 建扁平 Uint32Array 位图，直接跳过与本轮新页无关的旧图历史对。
  const peerIds = new Map();
  for (const page of cards) {
    const key = clusterKey(page);
    if (!peerIds.has(key)) peerIds.set(key, peerIds.size);
  }
  const reqIds = new Map();
  for (const page of requiredPages) {
    const key = clusterKey(page);
    if (!reqIds.has(key)) reqIds.set(key, reqIds.size);
  }
  const stride = Math.ceil(peerIds.size / 32);
  const bits = new Uint32Array(reqIds.size * stride);
  function addMembership(pair) {
    const keyA = clusterKey(pair);
    const keyB = clusterKey({ workId: pair.peerWorkId, pageKey: pair.peerPageKey });
    const reqA = reqIds.get(keyA);
    const reqB = reqIds.get(keyB);
    if (reqA === undefined && reqB === undefined) return;
    const peerA = peerIds.get(keyA);
    const peerB = peerIds.get(keyB);
    if (peerA === undefined || peerB === undefined) return;
    if (reqA !== undefined) bits[reqA * stride + (peerB >>> 5)] |= 1 << (peerB & 31);
    if (reqB !== undefined) bits[reqB * stride + (peerA >>> 5)] |= 1 << (peerA & 31);
  }
  function hasMembership(pair) {
    const keyA = clusterKey(pair);
    const keyB = clusterKey({ workId: pair.peerWorkId, pageKey: pair.peerPageKey });
    const reqA = reqIds.get(keyA);
    if (reqA !== undefined) {
      const peerB = peerIds.get(keyB);
      return peerB !== undefined && (bits[reqA * stride + (peerB >>> 5)] & (1 << (peerB & 31))) !== 0;
    }
    const reqB = reqIds.get(keyB);
    if (reqB !== undefined) {
      const peerA = peerIds.get(keyA);
      return peerA !== undefined && (bits[reqB * stride + (peerA >>> 5)] & (1 << (peerA & 31))) !== 0;
    }
    return false;
  }
  let checked = 0;
  for (const fact of completed) {
    addMembership(fact);
    if (++checked % size === 0) yield [];
  }
  let batch = [];
  for (const pair of candidates({ requiredPages, peerPages: cards }, matrix)) {
    if (!pair) {
      yield batch;
      batch = [];
      continue;
    }
    if (!hasMembership(pair) && !skipped?.has(canonicalPairKey(pair))) batch.push(pair);
    if (++checked % size === 0) {
      yield batch;
      batch = [];
    }
  }
  if (batch.length) yield batch;
}

export function planPairs({ cards, previousFacts, skipped, batchSize }) {
  const completed = (previousFacts.rows ?? previousFacts).filter(fact => fact.pairState === 'completed');

  return {
    get pending() {
      const batches = pendingBatches(cards, completed, skipped, batchSize ?? Infinity, previousFacts.matrix);
      return batchSize ? batches : Array.from(batches).flat();
    },
    get reused() {
      const members = new Set(cards.map(clusterKey));
      return completed.filter(fact => members.has(clusterKey(fact)) &&
        members.has(clusterKey({ workId: fact.peerWorkId, pageKey: fact.peerPageKey }))).map(factOf);
    },
  };
}
