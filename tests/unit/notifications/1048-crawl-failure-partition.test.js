// seq 1048 (G24): B01/B02/B03/B05/B06 不入侧栏；B04 普通抓取失败进普通区。
import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneOf } from '../../../src/server/notifications/zone-registry.js';
import { buildCards } from '../../../src/server/notifications/cards.js';

test('B08-1048 B01/B02/B03/B05/B06 不入栏，B04 入普通区', () => {
  for (const code of ['B01', 'B02', 'B03', 'B05', 'B06']) assert.equal(zoneOf(code), 'none', code);
  assert.equal(zoneOf('B04'), 'normal');
});

test('B08-1048 抓取失败事实成为 B04 普通区卡，无事实无卡，不臆造处理入口', () => {
  const failure = { kind: 'failure', ts: 500, detail: { chainId: 'c1', type: 'fetch' } };
  const [card] = buildCards({ crawlFailures: [{ artistId: 7, status: 'failed_retryable', events: [failure] }] });
  assert.deepEqual(
    [card.code, card.zone, card.key, card.count, card.lastAt, card.target],
    ['B04', 'normal', 'B04:7:fetch', 1, 500, null],
  );
  assert.deepEqual(buildCards({ crawlFailures: [] }), []);
});
