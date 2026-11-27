// seq 1048 (G24): B04 普通抓取失败在侧栏普通区呈现；不臆造处理入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { applyCards } from '../../../src/web/shell/notification-model.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { subjectOf, detailOf } from '../../../src/web/shell/notification-text.js';
import { loadSfc, renderSfc, textOf, byTestId } from './_notification-sfc.js';

test('B08-1048 抓取失败卡在普通区显示对象、次数与任务状态，不可点击', () => {
  const failure = (ts) => ({ kind: 'failure', ts, detail: { type: 'fetch' } });
  const model = applyCards(
    { units: [] },
    buildCards({ crawlFailures: [{ artistId: 5, status: 'failed_retryable', events: [failure(1), failure(2)] }] }),
    { visibleKeys: [] },
  );
  assert.deepEqual(model.units.map((u) => [u.key, u.zone]), [['B04', 'normal']]);
  const [entry] = model.units[0].entries;
  assert.equal(entryActionOf(entry), null);
  const { tree } = renderSfc(
    loadSfc('shell/NotificationUnit.vue', { subjectOf, detailOf, entryActionOf }),
    { unit: model.units[0] },
  );
  const text = textOf(tree);
  assert.match(text, /抓取失败/);
  assert.match(text, /画师 #5 · fetch/);
  assert.match(text, /2 次/);
  assert.match(text, /失败待重试/);
  assert.equal(byTestId(tree, 'notification-main')[0].tag, 'div');
});
