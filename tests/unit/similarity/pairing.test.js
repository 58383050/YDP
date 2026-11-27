import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizePair, necessaryPairs, planPairs } from '../../../src/server/similarity/pairing.js';
import { clusterKey } from '../../../src/server/similarity/cluster.js';

test('675 同画师约束：necessaryPairs 只配对给定集合，不引入外部画师页', () => {
  const pairs = necessaryPairs({
    requiredPages: [{ workId: 1, pageKey: null }],
    peerPages: [{ workId: 2, pageKey: null }],
  });
  assert.equal(pairs.length, 1);
  assert.deepEqual(pairs[0], { workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null });
});

test('685 新图互配：required×required 也进入必要集合', () => {
  const pairs = necessaryPairs({
    requiredPages: [{ workId: 1, pageKey: 'p0' }, { workId: 2, pageKey: 'p0' }],
    peerPages: [],
  });
  assert.equal(pairs.length, 1);
  assert.deepEqual(pairs[0], { workId: 1, pageKey: 'p0', peerWorkId: 2, peerPageKey: 'p0' });
});

test('675 跨画师不入比较：不在候选集合内的页不产生页对', () => {
  const pairs = necessaryPairs({
    requiredPages: [{ workId: 9, pageKey: null }],
    peerPages: [{ workId: 1, pageKey: null }],
  });
  assert.ok(pairs.every((pair) => pair.workId === 9 || pair.peerWorkId === 9));
});

test('685 normalizePair 无序规范化', () => {
  const a = normalizePair({ workId: 2, pageKey: null, peerWorkId: 1, peerPageKey: null });
  const b = normalizePair({ workId: 1, pageKey: null, peerWorkId: 2, peerPageKey: null });
  assert.deepEqual(a, b);
});

test('675 同页自身不成对', () => {
  assert.equal(normalizePair({ workId: 1, pageKey: null, peerWorkId: 1, peerPageKey: null }), null);
});

test('685 页对键由 clusterKey 组合：同页对去重、异页不合并', () => {
  const left = { workId: 1, pageKey: 'p0' };
  const right = { workId: 2, pageKey: null };
  assert.notEqual(clusterKey(left), clusterKey({ workId: 1, pageKey: 'p1' }));
  const pairs = necessaryPairs({
    requiredPages: [left, { ...left }],
    peerPages: [right],
  });
  assert.equal(pairs.length, 1);
  assert.deepEqual(pairs[0], { workId: 1, pageKey: 'p0', peerWorkId: 2, peerPageKey: null });
});
