import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimilarityNotifications } from '../../../src/web/shell/similarity-notifications.js';
import { applyCards, clearSolved } from '../../../src/web/shell/notification-model.js';
import { detailOf, subjectOf } from '../../../src/web/shell/notification-text.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';

test('1043 开始、真实分组进度及完成按同一条目更新，区分重排并可手动清理', async () => {
  for (const reordered of [true, false]) {
    let status = 'running';
    let clusters = [];
    let model = { units: [] };
    const messages = [];
    const notices = createSimilarityNotifications({
      readCompleted: async () => ({ rounds: [], nextCompletedSeq: 0 }),
      readRound: async (artistId, roundId) => ({ artistId, roundId, status, reordered, clusters }),
      onBadge() {},
      onCard(card) {
        model = applyCards(model, [card], { visibleKeys: [], ownsEntry: (entry) => entry.key === card.key });
        const entries = model.units[0].entries;
        assert.equal(entries.length, 1);
        assert.equal(entries[0].key, 'A01:1');
        assert.equal(entryActionOf(entries[0]), null);
        assert.equal(subjectOf(entries[0], [{ artistId: 1, name: '相似画师' }]), '相似画师');
        messages.push(detailOf(entries[0]));
      },
    });
    const send = (kind) => notices.onEvent({ kind, artistId: 1, roundId: 8, clusterCount: 999 });
    await send('similarity-started');
    clusters = [{}, {}];
    await send('similarity-group');
    status = 'completed';
    await send('similarity-complete');
    assert.deepEqual(messages, [
      '相似度检索中', '相似度检索中 · 已发布 2 组',
      reordered ? '相似度检索完成，瀑布流顺序已重排' : '相似度检索完成',
    ]);
    assert.equal(clearSolved(model, 'all').units.length, 0);
    await send('similarity-complete');
    assert.equal(messages.length, 3);
  }
});

test('1043 GET 轮次不匹配不出卡，迟到的运行状态不覆盖真实完成', async () => {
  const stale = Promise.withResolvers();
  const cards = [];
  const notices = createSimilarityNotifications({
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    readRound: async (artistId, roundId) => {
      if (roundId === 1) return { artistId, roundId: 99, status: 'completed', clusters: [] };
      return roundId == null ? stale.promise : { artistId, roundId, status: 'completed', clusters: [] };
    },
    onCard: (card) => cards.push(card),
    onBadge() {},
  });
  const initial = notices.refresh([4], null);
  await notices.onEvent({ kind: 'similarity-complete', artistId: 4, roundId: 1 });
  assert.equal(cards.length, 0);
  await notices.onEvent({ kind: 'similarity-complete', artistId: 4, roundId: 8 });
  stale.resolve({ artistId: 4, roundId: 8, status: 'running', clusters: [] });
  await initial;
  assert.deepEqual(cards.map((card) => card.state), ['completed']);
});

test('FINAL_ACTIVE_COMPLETION 1043 后开的轮先完成，最终文案以实际最后完成轮为准', async () => {
  const facts = new Map([5, 6].map((roundId) => [roundId, {
    artistId: 10, roundId, status: 'running', completedSeq: null, clusters: [],
  }]));
  const cards = [];
  const notices = createSimilarityNotifications({
    readRound: async (_artistId, roundId) => facts.get(roundId),
    readCompleted: async () => ({ rounds: [], nextCompletedSeq: 0 }),
    onBadge() {},
    onCard: (card) => cards.push(card),
  });
  const event = (kind, roundId) => notices.onEvent({ kind, artistId: 10, roundId });
  await event('similarity-started', 5);
  await event('similarity-started', 6);
  facts.set(6, { ...facts.get(6), status: 'completed', completedSeq: 1, reordered: false });
  await event('similarity-complete', 6);
  assert.equal(cards.at(-1).state, 'running');
  facts.set(5, { ...facts.get(5), status: 'completed', completedSeq: 2, reordered: true });
  await event('similarity-complete', 5);
  assert.deepEqual(new Set(cards.map(({ key }) => key)), new Set(['A01:10']));
  assert.equal(detailOf(cards.at(-1)), '相似度检索完成，瀑布流顺序已重排');
});
