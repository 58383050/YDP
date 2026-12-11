// seq 1047 (G22/A06): 普通区按真实件数显示；点击只进既有集中人工审核，不批准、删除或替换。
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { applyCards, toggleGroup } from '../../../src/web/shell/notification-model.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { detailOf } from '../../../src/web/shell/notification-text.js';
import { loadSfc } from './_notification-sfc.js';

test('B08-1047 待审件数如实显示，卡在普通区', () => {
  const model = applyCards({ units: [] }, buildCards({ restorePending: [{ id: 1 }, { id: 2 }] }), { visibleKeys: [] });
  assert.deepEqual(model.units.map((u) => [u.key, u.zone]), [['A06', 'normal']]);
  assert.match(detailOf(model.units[0].entries[0]), /待处理 2 项/);
  assert.equal(toggleGroup(model, 'A06').units[0].entries[0].count, 2);
});

test('B08-1047 点击只打开补回面板（待确认集中审核），不发任何请求', (t) => {
  const opened = [];
  const original = globalThis.fetch;
  globalThis.fetch = () => assert.fail('跳转不得发请求');
  t.after(() => { globalThis.fetch = original; });
  const [card] = buildCards({ restorePending: [{ id: 1 }] });
  const action = entryActionOf({ ...card, solved: false });
  assert.deepEqual(action, { kind: 'restore-pending' });
  const sidebar = loadSfc('shell/NotificationSidebar.vue', {
    exceptionNewCard: () => null,
    requestPanelLocate: () => 0,
    tokens: { layout: {} },
    NotificationUnit: {},
    ArchivePendingDialog: {},
    BindingCandidateDialog: {},
    ViewportEdge: {},
    setRestorePanelOpen: (open) => opened.push(open),
  });
  const ctx = { archivesOpen: false, candidateId: null };
  sidebar.methods.activate.call(ctx, action);
  assert.deepEqual(opened, [true]);
  assert.deepEqual(ctx, { archivesOpen: false, candidateId: null });
});
