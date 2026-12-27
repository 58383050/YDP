// seq 1103 服务端半区（黑盒进程版）：未决审核事项逐项出卡并指向原事项，决定后不再出卡。
import test from 'node:test';
import assert from 'node:assert/strict';
import { canUndo } from '../../../src/web/review/item-model.js';
import { startNotificationServer, getNotifications } from './_blackbox.js';

test('B08-1103 open 审核事项出卡，resolved 后消失', async (t) => {
  const srv = await startNotificationServer(t);
  const { body: { item } } = await srv.request('POST', '/api/review/items', {
    kind: 'source_conflict', subjectKey: '77', evidence: [{ type: 'note' }],
  });
  const [card] = (await getNotifications(srv)).cards;
  assert.deepEqual([card.code, card.zone, card.key], ['G499', 'important', `G499:${item.id}`]);
  assert.deepEqual(card.target, { kind: 'review', id: item.id });

  assert.equal((await srv.request('POST', `/api/review/items/${item.id}/decision`, { verdict: 'confirm' })).status, 200);
  assert.deepEqual((await getNotifications(srv)).cards, []);
});

test('B08-1103 拒绝保存为原审核结论，待办消失；撤销恢复待办与原证据', async (t) => {
  const srv = await startNotificationServer(t);
  const evidence = [{ type: 'note', detail: '冲突证据' }];
  const { body: { item } } = await srv.request('POST', '/api/review/items', {
    kind: 'source_conflict', subjectKey: '77', evidence,
  });
  const dec = await srv.request('POST', `/api/review/items/${item.id}/decision`, { verdict: 'reject' });
  assert.equal(dec.status, 200);
  assert.equal(dec.body.item.status, 'resolved');
  assert.deepEqual(dec.body.item.evidence, evidence);
  assert.equal(dec.body.decision.verdict, 'reject');
  const exp = await srv.request('GET', '/api/review/records/export');
  assert.equal(exp.body.decisions.find(({ id }) => id === dec.body.decision.id).verdict, 'reject');
  assert.deepEqual((await getNotifications(srv)).cards, []);

  assert.equal((await srv.request('POST', `/api/review/decisions/${dec.body.decision.id}/undo`, {})).status, 200);
  assert.equal((await getNotifications(srv)).cards[0].target.id, item.id);
});

test('B08-1103 重复拒绝返回冲突，工作台仍可撤回原拒绝并恢复待核', async (t) => {
  const srv = await startNotificationServer(t);
  const { body: { item } } = await srv.request('POST', '/api/review/items', {
    kind: 'source_conflict', subjectKey: '79', evidence: [{ type: 'note' }],
  });
  const dec = await srv.request('POST', `/api/review/items/${item.id}/decision`, { verdict: 'reject' });
  assert.equal(dec.status, 200);
  const dup = await srv.request('POST', `/api/review/items/${item.id}/decision`, { verdict: 'reject' });
  assert.deepEqual({ status: dup.status, body: dup.body }, { status: 409, body: { error: 'item_resolved' } });
  const exp = await srv.request('GET', '/api/review/records/export');
  assert.deepEqual(exp.body.decisions.map(({ id }) => id), [dec.body.decision.id]);

  const view = async () => (await srv.request('GET', '/api/review/items')).body.items[0];
  const closed = await view();
  assert.equal(closed.latestDecision.id, dec.body.decision.id);
  assert.equal(canUndo(closed.latestDecision), true);
  const undo = await srv.request('POST', `/api/review/decisions/${closed.latestDecision.id}/undo`, {});
  assert.equal(undo.body.restored, true);
  const reopened = await view();
  assert.equal(reopened.item.status, 'open');
  assert.equal(canUndo(reopened.latestDecision), false);
});
