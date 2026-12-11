// seq 1103 (S10-2): 人工审核待办以侧栏为集中入口，点击经既有审核深链定位到同一条记录；
// 不另设审核主导航或第二个待办聚合入口。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildCards } from '../../../src/server/notifications/cards.js';
import { entryActionOf } from '../../../src/web/shell/notification-targets.js';
import { parseHash } from '../../../src/web/shell/routes.js';
import { readWeb } from './_notification-sfc.js';

const WEB = path.resolve(import.meta.dirname, '../../../src/web');

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? files(full) : [full];
  });
}

test('B08-1103 审核待办卡点击定位到对应记录', () => {
  const [card] = buildCards({ reviewOpenItems: [{ id: 12 }] });
  const action = entryActionOf({ ...card, solved: false });
  assert.deepEqual(action, { kind: 'hash', hash: '#/review/12' });
  assert.deepEqual(parseHash(action.hash), { page: 'review', itemId: 12 });
});

test('B08-1103 登录失效卡打开扩展设置的账号标签；已解决的卡不再可点击', () => {
  const [card] = buildCards({ loginLapses: [{ platform: 'P', at: 1 }] });
  const action = entryActionOf({ ...card, solved: false });
  assert.deepEqual(parseHash(action.hash), { extension: 'account' });
  assert.equal(entryActionOf({ ...card, solved: true }), null);
});

test('B08-1103 顶栏无审核主导航，通知读面只有一个前端消费者', () => {
  assert.doesNotMatch(readWeb('shell/TopBarActions.vue'), /审核|#\/review/);
  const readers = files(WEB)
    .filter((file) => /\.(js|vue)$/.test(file) && /\bfetchNotifications\b/.test(fs.readFileSync(file, 'utf8')))
    .map((file) => path.relative(WEB, file).split(path.sep).join('/'))
    .sort();
  assert.deepEqual(readers, ['shell/NotificationSidebar.vue', 'shell/notification-api.js']);
});

test('B08-1103 归属与来源冲突入重要区，精确定位且保留普通审核与固定优先级', () => {
  const cards = buildCards({
    loginLapses: [{ platform: 'P', at: 1 }],
    dpyFailures: [{ artistId: 1, platform: 'P', status: 'failed' }],
    reviewOpenItems: [
      { id: 71, kind: 'work_owner_pending' },
      { id: 72, kind: 'source_conflict' },
      { id: 73, kind: 'account_ownership' },
    ],
  });
  assert.deepEqual(cards.map(({ code, zone }) => [code, zone]), [
    ['A02', 'important'], ['A15', 'important'],
    ['G499', 'important'], ['G499', 'important'], ['S10-2', 'normal'],
  ]);
  assert.deepEqual(cards.slice(2).map((card) => entryActionOf(card).hash), ['#/review/71', '#/review/72', '#/review/73']);
});

test('B08-1103 原审核卡提供拒绝并提交原裁决端点', async () => {
  const { loadSfc, renderSfc, byTestId, textOf } = await import('./_notification-sfc.js');
  const model = await import('../../../src/web/review/item-model.js');
  let submit;
  const options = loadSfc('review/ReviewItem.vue', {
    EvidencePanel: {},
    NoteEditor: {},
    kindBadgeClass: model.badgeClass,
    paramGroupOf: model.paramGroupOf,
    statusLabelOf: model.statusLabelOf,
    canUndoDecision: model.canUndo,
    canRepairDecision: model.canRepair,
    fetch: async (url, init) => {
      submit = { url, method: init.method, body: JSON.parse(init.body) };
      return { ok: true, json: async () => ({}) };
    },
  });
  const { vm, tree } = renderSfc(options, {
    entry: { item: { id: 72, kind: 'source_conflict', status: 'open', note: '' } },
  });
  const [select] = byTestId(tree, 'review-verdict');
  const option = select.children.find((child) => child.data?.attrs?.value === 'reject');
  assert.match(textOf(option), /拒绝/);
  vm.verdict = option.data.attrs.value;
  vm.apply();
  assert.deepEqual(submit, { url: '/api/review/items/72/decision', method: 'POST', body: { verdict: 'reject', payload: {}, note: '' } });
});
