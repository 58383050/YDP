// 490/491 黑盒集成用例（经真实 API #6/#7；任务原文来自 other_note 备注）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';
import { call, registerArtist, getItem, getAttribution } from './_fixture.js';

const getServer = createSharedServer(before, after, { prefix: 'r275-m4-ai-' });

test('490 备注转 AI 待处理任务；AI 不虚构反例（建议阶段零归属写入）', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const { body } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '71001' } });
  await call(srv, `/api/review/items/${body.item.id}/decision`, { method: 'POST', body: { verdict: 'other_note', note: '交给 AI 核对该作者' } });
  const list = await call(srv, '/api/review/items?subject=71001');
  const ai = list.body.items[0].ai;
  assert.equal(ai.status, 'pending_ai');
  assert.equal(ai.taskText, '交给 AI 核对该作者');
  const sub = await call(srv, '/api/ai-proposals', {
    method: 'POST',
    body: { taskId: ai.id, proposal: { suggestion: '疑似画师甲', scope: '该 PID', evidence: ['y:1'], uncertainty: '中' } },
  });
  assert.equal(sub.status, 200);
  assert.equal(sub.body.proposal.status, 'proposed');
  assert.equal(sub.body.proposal.id, ai.id, '建议挂回原任务，不新建第二条');
  assert.equal(getAttribution(db, 71001), null);
  const bad = await call(srv, '/api/ai-proposals', { method: 'POST', body: { taskId: ai.id, proposal: { suggestion: '' } } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error, 'empty_proposal');
});

test('491 批准后才执行；拒绝回待核；任务建议证据结果审计链', async () => {
  const srv = getServer();
  const db = srv.openDb();
  const artist = registerArtist(db);
  const { body } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '72001', evidence: [{ type: 'source', sourceId: 'y:72001' }] } });
  const itemId = body.item.id;
  await call(srv, `/api/review/items/${itemId}/decision`, { method: 'POST', body: { verdict: 'other_note', note: 'AI 核对' } });
  const taskId = (await call(srv, '/api/review/items?subject=72001')).body.items[0].ai.id;
  const sub = await call(srv, '/api/ai-proposals', {
    method: 'POST',
    body: { taskId, proposal: { suggestion: '确认主作者', verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } } },
  });
  const proposalId = sub.body.proposal.id;
  assert.equal(getAttribution(db, 72001), null);
  const approve = await call(srv, `/api/ai-proposals/${proposalId}/approve`, { method: 'POST' });
  assert.equal(approve.status, 200);
  assert.equal(approve.body.proposal.status, 'approved');
  assert.equal(getAttribution(db, 72001).mainArtistId, artist);
  const view = await call(srv, '/api/review/items?subject=72001');
  const item = view.body.items[0].item;
  assert.equal(item.evidence.some((e) => e.type === 'ai_gate' && e.decisionId === approve.body.decision.id), true);
  assert.equal(view.body.items[0].ai.proposal.suggestion, '确认主作者');
  assert.ok(view.body.items[0].latestDecision);
  const again = await call(srv, `/api/ai-proposals/${proposalId}/approve`, { method: 'POST' });
  assert.equal(again.status, 409);

  const { body: body2 } = await call(srv, '/api/review/items', { method: 'POST', body: { kind: 'work_owner_pending', subjectKey: '72002', evidence: [{ type: 'source', sourceId: 'y:72002' }] } });
  await call(srv, `/api/review/items/${body2.item.id}/decision`, { method: 'POST', body: { verdict: 'other_note', note: 'AI 二' } });
  const taskId2 = (await call(srv, '/api/review/items?subject=72002')).body.items[0].ai.id;
  const sub2 = await call(srv, '/api/ai-proposals', { method: 'POST', body: { taskId: taskId2, proposal: { suggestion: '不确定' } } });
  const reject = await call(srv, `/api/ai-proposals/${sub2.body.proposal.id}/reject`, { method: 'POST' });
  assert.equal(reject.status, 200);
  assert.equal(reject.body.proposal.status, 'rejected');
  assert.equal(getItem(db, body2.item.id).status, 'open');
});
