// 492（G-CAND-513）：审核结论选择即保存，但必须可可靠撤销及追溯。黑盒 HTTP + SQLite。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, call, getItem, getDecision } from '../attribution/_fixture.js';
import { receive } from '../attribution/_decide-helpers.js';

function getProposal(db, id) {
  return db.prepare('SELECT id, task_text AS taskText FROM ai_proposal WHERE id = ?').get(id) ?? null;
}

test('492 备注编辑可追溯可撤销：保存前值留存、撤销恢复原值、重复撤销真实反馈', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const { item } = await receive(srv, 'work_owner_pending', '58005');

  const saved = await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: '第一版备注' } });
  assert.equal(saved.status, 200);
  assert.equal(getItem(db, item.id).note, '第一版备注');
  const edits = getItem(db, item.id).evidence.filter((e) => e.type === 'note_edit');
  assert.equal(edits.length, 1);
  assert.equal(edits[0].before, '');
  assert.equal(edits[0].after, '第一版备注');
  assert.equal(edits[0].operator, 'local');
  assert.ok(edits[0].at);

  const undo = await call(srv, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(getItem(db, item.id).note, '');
  const evidence = getItem(db, item.id).evidence;
  assert.equal(evidence.filter((e) => e.type === 'note_edit').length, 1);
  const undoEntry = evidence.filter((e) => e.type === 'note_edit_undo');
  assert.equal(undoEntry.length, 1);
  assert.equal(undoEntry[0].restoredTo, '');

  const again = await call(srv, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'not_undoable');
});

test('492 第二次保存的撤销恢复到第一次的值（只撤销最近一次，不回退更早历史）', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const { item } = await receive(srv, 'work_owner_pending', '58007');
  await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'A' } });
  await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'B' } });
  const undo = await call(srv, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getItem(db, item.id).note, 'A');
  const edits = getItem(db, item.id).evidence.filter((e) => e.type === 'note_edit');
  assert.deepEqual(edits.map((e) => [e.before, e.after]), [['', 'A'], ['A', 'B']]);
});

test('492 备注撤销对不存在的记录如实 404，不伪造恢复', async (t) => {
  const srv = await startApp(t);
  const res = await call(srv, '/api/review/items/999999/note-undo', { method: 'POST' });
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'item_not_found');
});

test('492/F-06 审核备注结论写入后，早先的受控编辑不可撤销（不覆盖已持久保存的审核内容）', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const { item } = await receive(srv, 'work_owner_pending', '58031');
  assert.equal((await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'A' } })).status, 200);
  assert.equal((await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'B' } })).status, 200);
  const decided = await call(srv, `/api/review/items/${item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'C' },
  });
  assert.equal(decided.status, 200);
  assert.equal(getItem(db, item.id).note, 'C');

  const undo = await call(srv, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_changed');
  assert.equal(getItem(db, item.id).note, 'C');
  assert.equal(getProposal(db, decided.body.decision.payload.taskId).taskText, 'C');
});

test('492/F-06 审核备注结论撤销不得覆盖之后已持久保存的备注（反向版本保护）', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const { item } = await receive(srv, 'work_owner_pending', '58033');
  const decided = await call(srv, `/api/review/items/${item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'A' },
  });
  assert.equal(decided.status, 200);
  assert.equal(getItem(db, item.id).note, 'A');
  assert.equal((await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'B' } })).status, 200);

  const undo = await call(srv, `/api/review/decisions/${decided.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_changed');
  assert.equal(getItem(db, item.id).note, 'B');
  assert.equal(getDecision(db, decided.body.decision.id).status, 'applied');
});

test('492/F-06 与当前值相同的重复 PATCH 不产生可撤销写入，撤销恢复的是真实前值', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const { item } = await receive(srv, 'work_owner_pending', '58032');
  assert.equal((await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'C' } })).status, 200);
  const first = await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'D' } });
  assert.equal(first.status, 200);
  assert.equal(first.body.changed, true);
  const repeat = await call(srv, `/api/review/items/${item.id}`, { method: 'PATCH', body: { note: 'D' } });
  assert.equal(repeat.status, 200);
  assert.equal(repeat.body.changed, false);
  assert.equal(getItem(db, item.id).evidence.filter((e) => e.type === 'note_edit').length, 2);
  const undo = await call(srv, `/api/review/items/${item.id}/note-undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getItem(db, item.id).note, 'C');
});
