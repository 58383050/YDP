// seq 1054 (G30/N01、N04): 同对象同错误类型合并次数／时间／状态；A03 全体汇总为特例单卡；
// 每次按活体事实现算。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';

const failure = (ts, type, chainId = 'c1') => ({ kind: 'failure', ts, detail: { chainId, type } });
const task = (artistId, events) => ({ artistId, status: 'failed_retryable', events });

test('B08-1054 同画师同类型合并：次数相加、时间取最近、状态取实况', () => {
  const cards = buildCards({
    crawlFailures: [
      task(1, [failure(400, 'fetch'), failure(900, 'fetch')]),
      task(1, [failure(700, 'fetch', 'c2')]),
      task(2, [failure(950, 'fetch')]),
    ],
  });
  assert.deepEqual(cards.map((card) => [card.key, card.count, card.lastAt]), [
    ['B04:2:fetch', 1, 950],
    ['B04:1:fetch', 3, 900],
  ]);
  assert.equal(cards[1].state, 'failed_retryable');
});

test('B08-1054 N01_DISTINCT_TYPES 同画师不同错误类型分卡、各自计数', () => {
  const cards = buildCards({
    crawlFailures: [task(1, [failure(1, 'fetch'), failure(2, 'save'), failure(3, 'save')])],
  });
  assert.deepEqual(cards.map((card) => [card.key, card.count]), [['B04:1:save', 2], ['B04:1:fetch', 1]]);
});

test('B08-1054 已恢复的旧故障链不计入当前卡', () => {
  const events = [
    failure(1, 'fetch'),
    { kind: 'recovery', ts: 2, detail: { chainId: 'c1' } },
    failure(3, 'save', 'c2'),
  ];
  assert.deepEqual(buildCards({ crawlFailures: [task(1, events)] }).map((card) => card.key), ['B04:1:save']);
});

test('B08-1054 A03 全体待归档账号汇总为单卡', () => {
  const cards = buildCards({ pendingArchives: [{ id: 1 }, { id: 2 }] });
  assert.deepEqual(cards.map((card) => [card.key, card.count]), [['A03:all', 2]]);
});

test('B08-1054 每次按活体事实现算：事实消失卡即消失，入参不被改写', () => {
  const facts = { restorePending: Object.freeze([Object.freeze({ id: 1 })]) };
  assert.equal(buildCards(facts).length, 1);
  assert.equal(buildCards(facts)[0].count, 1);
  assert.deepEqual(buildCards({ restorePending: [] }), []);
});
