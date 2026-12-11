// 491（G-CAND-512）：AI 读取「其他见备注」分析并提出纠错方案，人工批准后才允许写入。
// 缺口与 485 同源（other_note 的可审计链缺 T/AI 建议/证据/结果）：本条核 AI 任务链的
// 建议不自动写入、人工批准后经同一结论应用路径执行，且任务原文与证据引用可回读。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from '../attribution/_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { receive, decide } from '../attribution/_decide-helpers.js';

test('491 备注转 AI 任务：任务原文入 decision 与 ai_proposal，AI 建议经人工批准才写入', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '58011', {
    evidence: [{ type: 'coop', authorUid: 'u-11' }],
  });
  const note = '请 AI 核对：该作品主作者是否为画师 ' + artist;
  const created = await decide(base, item.id, { verdict: 'other_note', note });
  assert.equal(created.status, 200);
  const taskId = created.body.decision.payload.taskId;
  // 任务原文＝备注原文（490/491），且同一原文在 decision 审计链（撤销删任务后仍可回读）
  assert.equal(attributionRepo.getProposal(taskId).taskText, note);
  assert.equal(attributionRepo.getDecision(created.body.decision.id).payload.taskText, note);
  assert.deepEqual(attributionRepo.getDecision(created.body.decision.id).payload.evidenceRefs, [
    { type: 'coop', index: 0 },
  ]);

  // AI 提出纠错建议：只持久化建议，不产生归属写入（按任务标识提交，不另建建议行）
  const submitted = await call(base, '/api/ai-proposals', {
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
  assert.equal(attributionRepo.getAttribution(58011), null); // 建议不自动写入

  // 人工批准 → 经既有受权结论应用路径执行，ai_gate 关联建议与结论
  const approved = await call(base, `/api/ai-proposals/${submitted.body.proposal.id}/approve`, { method: 'POST' });
  assert.equal(approved.status, 200);
  assert.equal(attributionRepo.getAttribution(58011).mainArtistId, artist);
  const gate = attributionRepo.getItem(item.id).evidence.find((e) => e.type === 'ai_gate');
  assert.equal(gate.proposalId, submitted.body.proposal.id);
  assert.equal(gate.decisionId, approved.body.decision.id);
  assert.equal(gate.operator, 'local');
});

test('491/F-13 撤销 other_note 结论不物理删除任务行与建议证据（审计链不断裂）', async (t) => {
  const { routes, attributionRepo, db } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'work_owner_pending', '58022', {
    evidence: [{ type: 'coop', authorUid: 'u-22' }],
  });
  const original = '其他，见备注：请核对主作者';
  const created = await decide(base, item.id, { verdict: 'other_note', note: original });
  assert.equal(created.status, 200);
  const taskId = created.body.decision.payload.taskId;
  const evidence = [{ kind: 'source', url: 'https://p.example.test/artworks/2' }];
  const submitted = await call(base, '/api/ai-proposals', {
    method: 'POST',
    body: {
      taskId,
      proposal: { suggestion: '将主作者设为画师 1', verdict: 'confirm', payload: { mainArtistId: 1 } },
      evidence,
    },
  });
  assert.equal(submitted.status, 200);

  // 撤销创建任务的人工结论：备注恢复前值，但任务行、建议与引用证据保留可回读。
  const undo = await call(base, `/api/review/decisions/${created.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, '', '备注恢复到结论前');
  const task = attributionRepo.getProposal(taskId);
  assert.ok(task, '任务行不得被物理删除');
  assert.deepEqual(task.evidence, evidence, '引用证据保留');
  assert.equal(task.status, 'proposed', '闸门状态保留（撤销不改写建议自身走到哪一步）');
  assert.equal(task.withdrawn, true, '结论已撤销 → 该建议失去当前资格');
  assert.equal(task.taskText, original, '任务原文保持建立时的事实');
  // F-13：撤销事实只存一处（review_decision.status）；任务表不得另设重复状态位。
  const proposalColumns = db.prepare('PRAGMA table_info(ai_proposal)').all().map((column) => column.name);
  assert.equal(proposalColumns.includes('withdrawn'), false, 'ai_proposal 不重复持久化撤销事实');

  // F-13：撤销后的历史建议不得再被批准执行，也不写入归属（如实 409，不静默成功）。
  const approve = await call(base, `/api/ai-proposals/${taskId}/approve`, { method: 'POST' });
  assert.equal(approve.status, 409);
  assert.equal(approve.body.error, 'task_withdrawn');
  assert.equal(attributionRepo.getAttribution(58022), null, '撤销后的批准不得写归属');
  assert.equal(attributionRepo.getItem(item.id).evidence.some((e) => e.type === 'ai_gate'), false);
});

test('491/F-13 事项备注后续编辑不改写建议所针对的任务原文', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '58021', {
    evidence: [{ type: 'coop', authorUid: 'u-21' }],
  });
  const original = '其他，见备注：请核对主作者';
  const created = await decide(base, item.id, { verdict: 'other_note', note: original });
  const taskId = created.body.decision.payload.taskId;

  // 事项备注在任务建立后被编辑（真实 PATCH），随后才提交针对该任务的建议。
  const patched = await call(base, `/api/review/items/${item.id}`, {
    method: 'PATCH',
    body: { note: 'Updated note B' },
  });
  assert.equal(patched.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, 'Updated note B');

  const submitted = await call(base, '/api/ai-proposals', {
    method: 'POST',
    body: {
      taskId,
      proposal: { suggestion: `将主作者设为画师 ${artist}`, verdict: 'confirm', payload: { mainArtistId: artist } },
    },
  });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.proposal.id, taskId, '建议挂回原任务，不新建第二条');
  assert.equal(submitted.body.proposal.taskText, original, '任务原文仍是建立时的事实');
  assert.equal(attributionRepo.listAllProposals().length, 1, '同一任务只有一行建议');
  assert.equal(attributionRepo.getProposal(taskId).status, 'proposed');
  // 建议不自动写入归属；人工闸门仍待确认。
  assert.equal(attributionRepo.getAttribution(58021), null);
});
