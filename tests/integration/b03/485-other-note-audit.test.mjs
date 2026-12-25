// 485（G-CAND-506）：其他见备注强制非空具体说明并保留待人工核验，备注不批准操作。
// 黑盒验证真实 HTTP API #2/#4/#5 与 SQLite 审计链。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, call, getItem, getDecision, getAttribution } from '../attribution/_fixture.js';
import { receive, decide } from '../attribution/_decide-helpers.js';

function getProposal(db, id) {
  const row = db.prepare('SELECT * FROM ai_proposal WHERE id = ?').get(id);
  if (!row) return null;
  return { id: row.id, itemId: row.item_id, taskText: row.task_text, status: row.status };
}

test('485 备注非空才受理；备注不结案；decision 保留任务原文与证据引用，撤销后仍可回读', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const { item } = await receive(srv, 'work_owner_pending', '58003', {
    evidence: [{ type: 'coop', authorUid: 'u-9' }],
  });
  for (const blank of ['', '   ']) {
    const rejected = await decide(srv, item.id, { verdict: 'other_note', note: blank });
    assert.equal(rejected.status, 400);
    assert.equal(rejected.body.error, 'invalid_note');
  }
  const note = '请人工核对：该作品署名疑似与来源账号不一致';
  const res = await decide(srv, item.id, { verdict: 'other_note', note });
  assert.equal(res.status, 200);
  const decisionId = res.body.decision.id;
  const decision = getDecision(db, decisionId);
  assert.equal(decision.verdict, 'other_note');
  assert.equal(decision.payload.taskText, note);
  assert.deepEqual(decision.payload.evidenceRefs, [{ type: 'coop', index: 0 }]);
  assert.equal(decision.payload.operator, 'local');
  assert.equal(decision.payload.result, 'task_created');
  assert.ok(Number.isInteger(decision.payload.taskId));
  assert.equal(decision.payload.aiSuggestion, null);
  assert.equal(decision.before.note, '');
  assert.equal(getItem(db, item.id).status, 'open');
  assert.equal(getAttribution(db, 58003), null);

  const undo = await call(srv, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getItem(db, item.id).note, '');
  const task = getProposal(db, decision.payload.taskId);
  assert.ok(task, '任务行不得被物理删除');
  assert.equal(task.taskText, note, '任务原文保持建立时的事实');
  assert.equal(getDecision(db, decisionId).payload.taskText, note);
});
