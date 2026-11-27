// seq 1053 (G29): 重要区固定顺序 A02>A01>A15>A09；只显示实际存在的条目。
import test from 'node:test';
import assert from 'node:assert/strict';
import { IMPORTANT_ORDER, zoneOf } from '../../../src/server/notifications/zone-registry.js';
import { buildCards } from '../../../src/server/notifications/cards.js';

const crawlFailure = {
  artistId: 1,
  status: 'failed_retryable',
  events: [{ kind: 'failure', ts: 9_999, detail: { chainId: 'c1', type: 'fetch' } }],
};

test('B08-1053 固定顺序为 A02、A01、A15、A09 且四项都在重要区', () => {
  assert.deepEqual([...IMPORTANT_ORDER], ['A02', 'A01', 'A15', 'A09']);
  for (const code of IMPORTANT_ORDER) assert.equal(zoneOf(code), 'important');
});

test('B08-1053 A02 在 A15 前，两者都在普通区之前（与发生时间无关）', () => {
  const cards = buildCards({
    crawlFailures: [crawlFailure],
    dpyFailures: [{ artistId: 1, platform: 'P', status: 'partial' }],
    loginLapses: [{ platform: 'D', at: 1 }],
  });
  assert.deepEqual(cards.map((card) => card.code), ['A02', 'A15', 'B04']);
  assert.deepEqual(cards[0].target, { kind: 'platform-login', platform: 'D' });
});

test('B08-1053 没有发生的事件不预留条目', () => {
  assert.deepEqual(buildCards({}), []);
  assert.deepEqual(buildCards({ loginLapses: [], pendingArchives: [], dpyFailures: [] }), []);
});
