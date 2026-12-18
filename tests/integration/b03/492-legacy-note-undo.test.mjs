// seq 492 / G-CAND-513（F-06）：旧库（038 之前）写入的 other_note 结论没有「写入时的备注原文/版本」。
// 两种观测在库里完全相同——备注从未被编辑，或编辑后又改回同一文本——不能凭列默认值声称「未变」，
// 否则会把后次合法保存当成同一次写入覆盖掉。撤销入口对这类结论如实 409 note_unverifiable，
// 由用户核对当前备注后重新作出结论（安全纠错路径）；新格式结论仍按记录版本做精确判定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from '../attribution/_fixture.js';
import { createTask } from '../../../src/server/attribution/ai-proposals.js';

// 升级前形态的 other_note 结论：备注已写、任务已建，但 decision.payload 无 taskText/noteVersion，
// 且备注版本停留在 038 的默认 0（真实旧库升级后的状态）。
function seedLegacyNoteDecision({ db, attributionRepo }, itemId, note) {
  attributionRepo.setItemNote(itemId, note);
  db.prepare('UPDATE review_item SET note_version = 0 WHERE id = ?').run(itemId);
  const task = createTask(attributionRepo, { itemId, taskText: note });
  const decision = attributionRepo.addDecision({
    itemId,
    verdict: 'other_note',
    payload: { taskId: task.id, operator: 'local' },
    before: { note: '', taskId: null },
    supersedes: null,
  });
  return { task, decision };
}

test('492/F-06 旧库结论无写入时版本事实：如实 409，不凭默认值声称未变', async (t) => {
  const fixture = attributionServerFixture(t);
  const { attributionRepo } = fixture;
  const base = await startServer(t, fixture.routes);
  const received = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '59011', evidence: [{ type: 'coop', authorUid: 'u-11' }] },
  });
  assert.equal(received.status, 200);
  const itemId = received.body.item.id;
  const note = '其他，见备注：请核对主作者';
  const { decision, task } = seedLegacyNoteDecision(fixture, itemId, note);

  const undo = await call(base, `/api/review/decisions/${decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_unverifiable', '不可核实的旧写入给出真实原因');
  assert.equal(attributionRepo.getItem(itemId).note, note, '不谎称已恢复、不清空备注');
  assert.equal(attributionRepo.getDecision(decision.id).status, 'applied', '撤销未生效');
  assert.ok(attributionRepo.getProposal(task.id), '任务行仍保留可回读');
});

test('492/F-06 旧库备注编辑后又改回同一文本：撤销不得覆盖后次保存', async (t) => {
  const fixture = attributionServerFixture(t);
  const { db, attributionRepo } = fixture;
  const base = await startServer(t, fixture.routes);
  const received = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '59012', evidence: [{ type: 'coop', authorUid: 'u-12' }] },
  });
  const itemId = received.body.item.id;
  const note = '其他，见备注：旧结论写入';
  const { decision } = seedLegacyNoteDecision(fixture, itemId, note);

  // 旧库的真实后续人工写入（038 之前没有版本列、也没有编辑审计）：A → B → A。
  db.prepare('UPDATE review_item SET note = ? WHERE id = ?').run('后续人工备注', itemId);
  db.prepare('UPDATE review_item SET note = ? WHERE id = ?').run(note, itemId);
  assert.equal(attributionRepo.getItem(itemId).note, note);
  assert.equal(attributionRepo.getItem(itemId).noteVersion, 0, '旧库两次写入都不改版本');

  // 观测与「从未编辑」完全相同；撤销必须如实拒绝，不能把最后一次人工保存改回空。
  const undo = await call(base, `/api/review/decisions/${decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 409);
  assert.equal(undo.body.error, 'note_unverifiable');
  assert.equal(attributionRepo.getItem(itemId).note, note, '后次合法保存不被覆盖');
  assert.equal(attributionRepo.getDecision(decision.id).status, 'applied');
});

test('492/F-06 新格式结论按写入时版本精确判定：未被覆盖才可撤销', async (t) => {
  const fixture = attributionServerFixture(t);
  const { attributionRepo } = fixture;
  const base = await startServer(t, fixture.routes);
  const received = await call(base, '/api/review/items', {
    method: 'POST',
    body: { kind: 'work_owner_pending', subjectKey: '59013', evidence: [{ type: 'coop', authorUid: 'u-13' }] },
  });
  const itemId = received.body.item.id;
  const decided = await call(base, `/api/review/items/${itemId}/decision`, {
    method: 'POST',
    body: { verdict: 'other_note', note: 'A' },
  });
  assert.equal(decided.status, 200);
  assert.equal(attributionRepo.getDecision(decided.body.decision.id).payload.noteVersion, 1);

  const undo = await call(base, `/api/review/decisions/${decided.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(attributionRepo.getItem(itemId).note, '');
  assert.equal(attributionRepo.getDecision(decided.body.decision.id).status, 'undone');
});
