// seq 1055 (G-N05-N08): 未读数字与标记、可见才已读、未解决禁清理、已解决逐条与一键清理、
// 进度刷新不造新未读、已读不等于已处理；会话态重启即空，卡按活体事实重建。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import {
  applyCards, clearSolved, markVisibleRead, unreadCardCount,
} from '../../../src/web/shell/notification-model.js';
import { getNotificationsUi } from '../../../src/web/shell/store.js';

const EMPTY = { units: [] };
const hidden = { visibleKeys: [] };
const candidates = (...ids) => buildCards({ bindingCandidates: ids.map((id) => ({ id })) });
const solvedKeys = (model) => model.units.flatMap((unit) => unit.entries.filter((e) => e.solved).map((e) => e.key));
const allKeys = (model) => model.units.flatMap((unit) => unit.entries.map((e) => e.key));

test('B08-1055 新卡未读计数；只有真正可见的卡变已读', () => {
  const cards = buildCards({ bindingCandidates: [{ id: 1 }], pendingArchives: [{ id: 2 }] });
  const model = applyCards(EMPTY, cards, hidden);
  assert.equal(unreadCardCount(model), 2);
  const read = markVisibleRead(model, ['A04']);
  assert.equal(unreadCardCount(read), 1);
  assert.deepEqual(read.units.map((u) => [u.key, u.unread]).sort(), [['A03', true], ['A04', false]]);
  assert.equal(markVisibleRead(read, ['A04']), read, '没有新的可见未读时模型原样返回');
});

test('B08-1055 已读不等于已处理；未解决卡拒绝清理', () => {
  const read = markVisibleRead(applyCards(EMPTY, candidates(1), hidden), ['A04']);
  assert.deepEqual(solvedKeys(read), []);
  assert.deepEqual(allKeys(clearSolved(read, 'all')), ['A04:1']);
  assert.deepEqual(allKeys(clearSolved(read, ['A04:1'])), ['A04:1']);
});

test('B08-1055 已解决可逐条清理或一键清理全部', () => {
  const full = applyCards(EMPTY, candidates(1, 2, 3), hidden);
  const model = applyCards(full, candidates(3), hidden);
  assert.deepEqual(solvedKeys(model).sort(), ['A04:1', 'A04:2']);
  assert.deepEqual(allKeys(clearSolved(model, ['A04:1'])).sort(), ['A04:2', 'A04:3']);
  assert.deepEqual(allKeys(clearSolved(model, 'all')), ['A04:3']);
  assert.deepEqual(clearSolved(applyCards(full, [], hidden), 'all').units, [], '清空后的分组不留空壳');
});

test('B08-1055 次数与时间刷新（进度类）不制造新未读', () => {
  const crawl = (count) => buildCards({
    crawlFailures: [{
      artistId: 1,
      status: count > 1 ? 'running' : 'failed_retryable',
      events: Array.from({ length: count }, (_, i) => ({ kind: 'failure', ts: i + 1, detail: { type: 'fetch' } })),
    }],
  });
  const read = markVisibleRead(applyCards(EMPTY, crawl(1), hidden), ['B04']);
  const next = applyCards(read, crawl(3), hidden);
  assert.equal(next.units[0].entries[0].count, 3);
  assert.equal(unreadCardCount(next), 0);
});

test('B08-1055 会话态初始为空（重启即空），首次读取按活体事实重建且不带历史已解决', () => {
  const ui = getNotificationsUi();
  assert.deepEqual([ui.expanded, ui.model.units.length, ui.visibleKeys.length], [false, 0, 0]);
  const rebuilt = applyCards(ui.model, candidates(7), hidden);
  assert.deepEqual(allKeys(rebuilt), ['A04:7']);
  assert.deepEqual(solvedKeys(rebuilt), []);
});
