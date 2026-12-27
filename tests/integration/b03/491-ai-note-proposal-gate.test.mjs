// 491（G-CAND-512）：AI 读取「其他见备注」分析并提出纠错方案，人工批准后才允许写入。
// 黑盒验证真实 HTTP API 与 SQLite 审计链。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp, call, registerArtist, getItem, getDecision, getAttribution } from '../attribution/_fixture.js';
import { receive, decide } from '../attribution/_decide-helpers.js';

function getProposal(db, id) {
  const row = db.prepare(
    `SELECT p.*, (
       SELECT COUNT(*) FROM review_decision d
       WHERE d.verdict = 'other_note' AND d.status = 'undone'
         AND json_extract(d.payload, '$.taskId') = p.id
     ) AS undone_count FROM ai_proposal p WHERE p.id = ?`,
  ).get(id);
  if (!row) return null;
  return {
    id: row.id,
    itemId: row.item_id,
    taskText: row.task_text,
    evidence: JSON.parse(row.evidence || '[]'),
    status: row.status,
    withdrawn: row.undone_count > 0,
  };
}

test('491 备注转 AI 任务：任务原文入 decision 与 ai_proposal，AI 建议经人工批准才写入', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '58011', {
    evidence: [{ type: 'coop', authorUid: 'u-11' }],
  });
  const note = '请 AI 核对：该作品主作者是否为画师 ' + artist;
  const created = await decide(srv, item.id, { verdict: 'other_note', note });
  assert.equal(created.status, 200);
  const taskId = created.body.decision.payload.taskId;
  assert.equal(getProposal(db, taskId).taskText, note);
  assert.equal(getDecision(db, created.body.decision.id).payload.taskText, note);
  assert.deepEqual(getDecision(db, created.body.decision.id).payload.evidenceRefs, [{ type: 'coop', index: 0 }]);

  const submitted = await call(srv, '/api/ai-proposals', {
    method: 'POST',
    body: {
      taskId,
      proposal: { suggestion: `将主作者设为画师 ${artist}`, verdict: 'confirm', payload: { mainArtistId: artist } },
      evidence: [{ kind: 'source', url: 'https://p.example.test/artworks/1' }],
    },
  });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.proposal.id, taskId, '建议写回同一条任务行');
  assert.equal(submitted.body.proposal.taskText, note, '任务原文保持建立时的事实');
  assert.equal(getAttribution(db, 58011), null);

  const approved = await call(srv, `/api/ai-proposals/${submitted.body.proposal.id}/approve`, { method: 'POST' });
  assert.equal(approved.status, 200);
  assert.equal(getAttribution(db, 58011).mainArtistId, artist);
  const gate = getItem(db, item.id).evidence.find((e) => e.type === 'ai_gate');
  assert.equal(gate.proposalId, submitted.body.proposal.id);
  assert.equal(gate.decisionId, approved.body.decision.id);
  assert.equal(gate.operator, 'local');
});

test('491/F-13 撤销 other_note 结论不物理删除任务行与建议证据（审计链不断裂）', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const { item } = await receive(srv, 'work_owner_pending', '58022', {
    evidence: [{ type: 'coop', authorUid: 'u-22' }],
  });
  const original = '其他，见备注：请核对主作者';
  const created = await decide(srv, item.id, { verdict: 'other_note', note: original });
  assert.equal(created.status, 200);
  const taskId = created.body.decision.payload.taskId;
  const evidence = [{ kind: 'source', url: 'https://p.example.test/artworks/2' }];
  const submitted = await call(srv, '/api/ai-proposals', {
    method: 'POST',
    body: {
      taskId,
      proposal: { suggestion: '将主作者设为画师 1', verdict: 'confirm', payload: { mainArtistId: 1 } },
      evidence,
    },
  });
  assert.equal(submitted.status, 200);

  const undo = await call(srv, `/api/review/decisions/${created.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(getItem(db, item.id).note, '', '备注恢复到结论前');
  const task = getProposal(db, taskId);
  assert.ok(task, '任务行不得被物理删除');
  assert.deepEqual(task.evidence, evidence, '引用证据保留');
  assert.equal(task.status, 'proposed');
  assert.equal(task.withdrawn, true, '结论已撤销 → 该建议失去当前资格');
  assert.equal(task.taskText, original);
  const proposalColumns = db.prepare('PRAGMA table_info(ai_proposal)').all().map((column) => column.name);
  assert.equal(proposalColumns.includes('withdrawn'), false, 'ai_proposal 不重复持久化撤销事实');

  const approve = await call(srv, `/api/ai-proposals/${taskId}/approve`, { method: 'POST' });
  assert.equal(approve.status, 409);
  assert.equal(approve.body.error, 'task_withdrawn');
  assert.equal(getAttribution(db, 58022), null);
  assert.equal(getItem(db, item.id).evidence.some((e) => e.type === 'ai_gate'), false);
});

test('491/F-13 事项备注后续编辑不改写建议所针对的任务原文', async (t) => {
  const srv = await startApp(t);
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { item } = await receive(srv, 'work_owner_pending', '58021', {
    evidence: [{ type: 'coop', authorUid: 'u-21' }],
  });
  const original = '其他，见备注：请核对主作者';
  const created = await decide(srv, item.id, { verdict: 'other_note', note: original });
  const taskId = created.body.decision.payload.taskId;

  const patched = await call(srv, `/api/review/items/${item.id}`, {
    method: 'PATCH',
    body: { note: 'Updated note B' },
  });
  assert.equal(patched.status, 200);
  assert.equal(getItem(db, item.id).note, 'Updated note B');

  const submitted = await call(srv, '/api/ai-proposals', {
    method: 'POST',
    body: {
      taskId,
      proposal: { suggestion: `将主作者设为画师 ${artist}`, verdict: 'confirm', payload: { mainArtistId: artist } },
    },
  });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.proposal.id, taskId);
  assert.equal(submitted.body.proposal.taskText, original);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ai_proposal').get().n, 1);
  assert.equal(getProposal(db, taskId).status, 'proposed');
  assert.equal(getAttribution(db, 58021), null);
});
