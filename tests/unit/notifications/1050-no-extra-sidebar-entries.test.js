// seq 1050 (G26): 不额外加入右侧通知栏——聚合输出只含登记且入栏的码。
import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneOf } from '../../../src/server/notifications/zone-registry.js';
import { buildCards } from '../../../src/server/notifications/cards.js';

const NOT_IN_SIDEBAR = ['B01', 'B02', 'B03', 'B05', 'B06', 'B07', 'C01', 'C02', 'C03', 'D01', 'D02', 'D03'];

// 每个提供方位都给事实：聚合器能出的卡全集。
const everyFact = {
  loginLapses: [{ platform: 'P', at: 1 }],
  pendingArchives: [{ id: 1 }],
  bindingCandidates: [{ id: 2 }],
  reviewOpenItems: [{ id: 3 }],
  restorePending: [{ id: 4 }],
  crawlFailures: [{
    artistId: 5,
    status: 'failed_retryable',
    events: [{ kind: 'failure', ts: 1, detail: { chainId: 'c', type: 'fetch' } }],
  }],
  downloadRows: [{ workId: 6, pageIndex: 0, status: 'failed', error: 'download_http_connection', attempts: 1 }],
  dpyFailures: [{ artistId: 7, platform: 'P', status: 'failed' }],
};

test('B08-1050 出卡码全部是入栏码且带唯一源文案', () => {
  const cards = buildCards(everyFact);
  assert.deepEqual(cards.map((card) => card.code).sort(), ['A02', 'A03', 'A04', 'A06', 'A15', 'B04', 'C04', 'S10-2']);
  for (const card of cards) {
    assert.ok(['important', 'normal'].includes(zoneOf(card.code)), card.code);
    assert.equal(card.zone, zoneOf(card.code));
    assert.equal(typeof card.label, 'string', card.code);
  }
});

test('B08-1050 12 个不入栏码在聚合输出中零出现', () => {
  const emitted = new Set(buildCards(everyFact).map((card) => card.code));
  assert.equal(NOT_IN_SIDEBAR.length, 12);
  for (const code of NOT_IN_SIDEBAR) {
    assert.equal(zoneOf(code), 'none', code);
    assert.equal(emitted.has(code), false, code);
  }
});
