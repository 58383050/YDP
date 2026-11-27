// seq 1051 (G27): C04 无网络下载等待恢复在侧栏普通区呈现；恢复后由既有任务自动继续，
// 侧栏不提供重试入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { applyCards } from '../../../src/web/shell/notification-model.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { subjectOf, detailOf } from '../../../src/web/shell/notification-text.js';

test('B08-1051 下载等待卡在普通区显示作品页与等待状态，无点击入口', () => {
  const cards = buildCards({
    downloadRows: [{ workId: 9, pageIndex: 2, status: 'waiting', error: 'download_connection' }],
  });
  const model = applyCards({ units: [] }, cards, { visibleKeys: [] });
  assert.deepEqual(model.units.map((u) => [u.key, u.zone, u.label]), [['C04', 'normal', '下载等待网络恢复']]);
  const [entry] = model.units[0].entries;
  assert.equal(subjectOf(entry), '作品 #9 · 页 2');
  assert.match(detailOf(entry), /等待网络恢复/);
  assert.equal(entryActionOf(entry), null);
  const gone = applyCards(model, [], { visibleKeys: [] });
  assert.equal(detailOf(gone.units[0].entries[0]), '已解决');
});
