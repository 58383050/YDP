// 490/491 集成用例（经真实 API #6/#7；任务原文来自 other_note 备注）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';

test('490 备注转 AI 待处理任务；AI 不虚构反例（建议阶段零归属写入）', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { body } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '71001' } });
  await call(base, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'other_note', note: '交给 AI 核对该作者' } });
  // 路由断言：other_note 不再是无后续动作的人工待核，任务建立且可从列表读到
  const list = await call(base, '/api/review/items?subject=71001');
  const ai = list.body.items[0].ai;
  assert.equal(ai.status, 'pending_ai'); // 无外部 AI 时任务持久待 AI 处理（C11）
  assert.equal(ai.taskText, '交给 AI 核对该作者');
  // 外部 AI 经唯一写入面提交建议（真实 API #6）：按任务标识写回同一条任务行。
  const sub = await call(base, '/api/ai-proposals', {
    method: 'POST',
    body: { taskId: ai.id, proposal: { suggestion: '疑似画师甲', scope: '该 PID', evidence: ['y:1'], uncertainty: '中' } },
  });
  assert.equal(sub.status, 200);
  assert.equal(sub.body.proposal.status, 'proposed');
  assert.equal(sub.body.proposal.id, ai.id, '建议挂回原任务，不新建第二条');
  // 反例：建议不虚构——归属行零写入
  assert.equal(attributionRepo.getAttribution(71001), null);
  // 输入校验：空建议 400（形状先于任务状态）
  const bad = await call(base, '/api/ai-proposals', { method: 'POST', body: { taskId: ai.id, proposal: { suggestion: '' } } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'empty_proposal');
});

test('491 批准后才执行；拒绝回待核；任务建议证据结果审计链', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { body } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '72001', evidence: [{ type: 'source', sourceId: 'y:72001' }] } });
  const itemId = body.item.id;
  await call(base, `/api/review/items/${itemId}/decision`, { method: 'POST', body: { verdict: 'other_note', note: 'AI 核对' } });
  const taskId = (await call(base, '/api/review/items?subject=72001')).body.items[0].ai.id;
  const sub = await call(base, '/api/ai-proposals', {
    method: 'POST',
    body: { taskId, proposal: { suggestion: '确认主作者', verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } } },
  });
  const proposalId = sub.body.proposal.id;
  // 闸门：批准前不执行（归属零写入）
  assert.equal(attributionRepo.getAttribution(72001), null);
  // approve：经 §3.2 同一结论应用路径执行
  const approve = await call(base, `/api/ai-proposals/${proposalId}/approve`, { method: 'POST' });
  assert.equal(approve.status, 200);
  assert.equal(approve.body.proposal.status, 'approved');
  assert.equal(attributionRepo.getAttribution(72001).mainArtistId, artist); // 此时才执行
  // 审计链：任务原文、AI 建议、引用证据、确认者与处理结果可回查
  const view = await call(base, '/api/review/items?subject=72001');
  const item = view.body.items[0].item;
  assert.equal(item.evidence.some((e) => e.type === 'ai_gate' && e.decisionId === approve.body.decision.id), true);
  const aiRow = view.body.items[0].ai;
  assert.equal(aiRow.proposal.suggestion, '确认主作者');
  assert.ok(view.body.items[0].latestDecision); // 处理结果（经 applyDecision 的决策行）
  // 已决再决 → 409
  const again = await call(base, `/api/ai-proposals/${proposalId}/approve`, { method: 'POST' });
  assert.equal(again.status, 409);
  // reject 回 open
  const { body: body2 } = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '72002', evidence: [{ type: 'source', sourceId: 'y:72002' }] } });
  await call(base, `/api/review/items/${body2.item.id}/decision`, { method: 'POST', body: { verdict: 'other_note', note: 'AI 二' } });
  const taskId2 = (await call(base, '/api/review/items?subject=72002')).body.items[0].ai.id;
  const sub2 = await call(base, '/api/ai-proposals', { method: 'POST', body: { taskId: taskId2, proposal: { suggestion: '不确定' } } });
  const reject = await call(base, `/api/ai-proposals/${sub2.body.proposal.id}/reject`, { method: 'POST' });
  assert.equal(reject.status, 200);
  assert.equal(reject.body.proposal.status, 'rejected');
  assert.equal(attributionRepo.getItem(body2.item.id).status, 'open'); // 证据不足继续待核
});
