// 第4阶段（用户 2026-12-19 裁决 6）：杂图反查失败或无法确认作者须进通知栏，页面同步呈现状态。
// 规则原文：区分网络/配额受限与真实无证据；来源与证据耗尽后才进通知栏。
// 本文件只核对通知出卡与页面状态同步的纯函数契约，不触网、不落盘。
// 拟定落点（阶段到达时按实际实现重新核对）：src/server/notifications/misc-search-cards.js
//   （现有 zone-registry/cards 无杂图码，新增码由整改时在分区表登记，本文件只断言「按种类区分」）
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { zoneOf } from '../../../src/server/notifications/zone-registry.js';

const MODULE = new URL('../../../src/server/notifications/misc-search-cards.js', import.meta.url);
const load = () => import(MODULE.href);

const failure = (imageId, kind) => ({
  imageId,
  relPath: `p/${imageId}.png`,
  status: kind === 'no_evidence' ? 'no_match' : 'failed',
  failureReason: kind === 'network' ? 'connection' : kind === 'limited' ? 'rate_limited' : null,
});

test('第4阶段 通知：网络/配额失败与真实无证据是两张不同卡，不合并成同一码', async () => {
  const { miscSearchCards } = await load();
  const cards = miscSearchCards({ failures: [failure(1, 'network'), failure(2, 'limited'), failure(3, 'no_evidence')] });
  const byImage = new Map(cards.map((card) => [card.imageId, card]));
  assert.notEqual(byImage.get(1).code, byImage.get(3).code, '网络失败与无证据必须可区分');
  assert.equal(byImage.get(2).code, byImage.get(1).code, '网络与配额受限同属「非无证据」一类');
  assert.equal(byImage.get(3).kind, 'no_evidence');
});

test('第4阶段 通知：每个失败对象都带可回跳的页面目标，不只给一段文字', async () => {
  const { miscSearchCards } = await load();
  const [card] = miscSearchCards({ failures: [failure(7, 'no_evidence')] });
  assert.equal(card.target.kind, 'misc-search-image');
  assert.equal(card.target.imageId, 7);
  assert.ok(card.target.batchId != null, '回跳必须带批次，页面据此定位');
});

test('第4阶段 通知：同一图同一类反复失败合并更新次数，不刷屏', async () => {
  const { miscSearchCards } = await load();
  const cards = miscSearchCards({
    failures: [failure(9, 'network'), { ...failure(9, 'network'), at: 2 }],
  });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].count, 2);
});

test('第4阶段 通知：聚合进既有通知出卡，新码在分区表登记为真实分区', async () => {
  const { miscSearchCards } = await load();
  const cards = miscSearchCards({ failures: [failure(1, 'network'), failure(3, 'no_evidence')] });
  const code = cards[0].code;
  assert.ok(['important', 'normal'].includes(zoneOf(code)), `${code} 必须有真实分区`);
  const merged = buildCards({ miscSearchFailures: [failure(1, 'network')] });
  assert.ok(merged.some((card) => card.code === code), '必须经既有 buildCards 出卡，不另开通知面');
});

test('第4阶段 通知：页面同步——失败图在结果页有对应状态与文案，不只通知栏可见', () => {
  const view = fs.readFileSync(new URL('../../../src/server/misc-search/view.js', import.meta.url), 'utf8');
  assert.match(view, /failed/, '结果页必须保留失败区');
  assert.match(view, /no_match|unknown/, '结果页必须保留无证据区');
  const labels = fs.readFileSync(new URL('../../../src/web/misc-search/misc-search-labels.js', import.meta.url), 'utf8');
  assert.match(labels, /rate_limited/, '受限原因有真实文案');
  assert.match(labels, /source_failed|connection|timeout/, '网络类原因有真实文案');
});