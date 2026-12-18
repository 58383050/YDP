import test from 'node:test';
import assert from 'node:assert/strict';
import { createExceptionFeed } from '../../../src/web/artist-panel/exception-feed.js';
import { getPanelUi, setNotificationsUi, setTaskSelection, setExceptionNewBatch } from '../../../src/web/shell/store.js';

function setup() {
  const state = { ids: [], loaded: false, subjects: [] };
  const events = [];
  const artists = [1, 2].map(artistId => ({ artistId, accounts: [{
    platform: 'P', accountUid: String(artistId), health: { faults: [{ issue: 'f' + artistId }] },
  }] }));
  let items;
  const feed = createExceptionFeed({ state, artists: () => artists, mode: () => 'exception',
    leave: notice => events.push(notice), onNewArtists: ids => events.push(ids), fetchItems: async () => items });
  return { state, events, async read(list, source) {
    items = list.map(([kind, subjectKey, identityAccount], i) => ({ identityAccount, item: { id: i + 1, kind, subjectKey } }));
    await feed.read({ source });
  } };
}

test('143 身份待办按平台和 UID 精确归属，作品及不同平台均不映射', async () => {
  const s = setup();
  await s.read([['account_ownership','p:1',{ platform: 'p', accountUid: '1' }], ['work_owner_pending','2'], ['work_owner_pending','identity:p:2'], ['account_ownership','u-d-2',{ platform: 'd', accountUid: '2' }]]);
  assert.deepEqual(s.state.ids, [1]);
});
test('191 人工重读只更新基线，后台新增才能通知', async () => {
  const s = setup();
  await s.read([]);
  await s.read([['fault','f1']], 'manual');
  await s.read([['fault','f1'], ['fault','f2']], 'background');
  assert.deepEqual(s.events, [[2]]);
});
test('196 无处理凭据的空集只能静默退出', async () => {
  const s = setup();
  await s.read([['fault','f1']]);
  await s.read([], 'background');
  assert.deepEqual(s.events, [false]);
});
test('272 同运行保留任务，换代清选择和旧通知', () => {
  setNotificationsUi({ runId: 'a' });
  setTaskSelection(32);
  setExceptionNewBatch([1, 2]);
  setNotificationsUi({ runId: 'a' });
  assert.equal(getPanelUi().taskUi.selectedTaskId, 32);
  setNotificationsUi({ runId: 'b' });
  assert.equal(getPanelUi().taskUi.selectedTaskId, null);
  assert.equal(getPanelUi().exceptionNew, null);
});
