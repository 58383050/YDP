// seq 492 / G-CAND-513（F-06）：旧库（038 之前）写入的 other_note 结论没有「写入时的备注原文/版本」。
// 撤销入口对这类结论如实 409 note_unverifiable；新格式结论按记录版本精确判定。黑盒 HTTP + SQLite。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, call, getItem, getDecision } from '../attribution/_fixture.js';

function seedLegacyNoteDecision(db, itemId, note) {
  db.prepare('UPDATE review_item SET note = ?, note_version = 0 WHERE id = ?').run(note, itemId);
  const taskId = Number(
    db.prepare("INSERT INTO ai_proposal (item_id, task_text, status) VALUES (?, ?, 'pending_ai')").run(itemId, note).lastInsertRowid,
  );
  const decisionId = Number(
    db.prepare(
      "INSERT INTO review_decision (item_id, verdict, payload, \"before\", supersedes, status) VALUES (?, 'other_note', ?, ?, NULL, 'applied')",
    ).run(itemId, JSON.stringify({ taskId, operator: 'local' }), JSON.stringify({ note: '', taskId: null })).lastInsertRowid,
  );
  return { taskId, decisionId };
}

test('492/F-06 旧库结论无写入时版本事实：如实 409，不凭默认值声称未变', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const received = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '59011', evidence: [{ type: 'coop', authorUid: 'u-11' }] },
  });
  assert.equal(received.status, 200);
  const itemId = received.body.item.id;
  const note = '其他，见备注：请核对主作者';
  const { decisionId, taskId } = seedLegacyNoteDecision(db, itemId, note);

  const undo = await call(srv, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_unverifiable');
  assert.equal(getItem(db, itemId).note, note);
  assert.equal(getDecision(db, decisionId).status, 'applied');
  assert.ok(db.prepare('SELECT id FROM ai_proposal WHERE id = ?').get(taskId), '任务行仍保留可回读');
});

test('492/F-06 旧库备注编辑后又改回同一文本：撤销不得覆盖后次保存', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const received = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '59012', evidence: [{ type: 'coop', authorUid: 'u-12' }] },
  });
  const itemId = received.body.item.id;
  const note = '其他，见备注：旧结论写入';
  const { decisionId } = seedLegacyNoteDecision(db, itemId, note);

  db.prepare('UPDATE review_item SET note = ? WHERE id = ?').run('后续人工备注', itemId);
  db.prepare('UPDATE review_item SET note = ? WHERE id = ?').run(note, itemId);
  assert.equal(getItem(db, itemId).note, note);
  assert.equal(getItem(db, itemId).noteVersion, 0);

  const undo = await call(srv, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_unverifiable');
  assert.equal(getItem(db, itemId).note, note);
  assert.equal(getDecision(db, decisionId).status, 'applied');
});

test('492/F-06 新格式结论按写入时版本精确判定：未被覆盖才可撤销', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const received = await call(srv, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '59013', evidence: [{ type: 'coop', authorUid: 'u-13' }] },
  });
  const itemId = received.body.item.id;
  const decided = await call(srv, `/api/review/items/${itemId}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'A' },
  });
  assert.equal(decided.status, 200);
  assert.equal(getDecision(db, decided.body.decision.id).payload.noteVersion, 1);

  const undo = await call(srv, `/api/review/decisions/${decided.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getItem(db, itemId).note, '');
  assert.equal(getDecision(db, decided.body.decision.id).status, 'undone');
});
