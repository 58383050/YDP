// 485（G-CAND-506）：其他见备注强制非空具体说明并保留待人工核验，备注不批准操作。
// 缺口＝decision payload 只有 taskId/operator，备注原文 T 不在 decision 任何字段，
// 撤销物理删除任务后 T 不可恢复（可审计链不成立）。本用例经真实 API #2/#4/#5 建立。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from '../attribution/_fixture.js';
import { receive, decide } from '../attribution/_decide-helpers.js';

test('485 备注非空才受理；备注不结案；decision 保留任务原文与证据引用，撤销后仍可回读', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'work_owner_pending', '58003', {
    evidence: [{ type: 'coop', authorUid: 'u-9' }],
  });
  // 空白/纯空格备注无效（强制非空具体说明）
  for (const blank of ['', '   ']) {
    const rejected = await decide(base, item.id, { verdict: 'other_note', note: blank });
    assert.equal(rejected.status, 400);
    assert.equal(rejected.body.error, 'invalid_note');
  }
  const note = '请人工核对：该作品署名疑似与来源账号不一致';
  const res = await decide(base, item.id, { verdict: 'other_note', note });
  assert.equal(res.status, 200);
  const decisionId = res.body.decision.id;
  const decision = attributionRepo.getDecision(decisionId);
  assert.equal(decision.verdict, 'other_note');
  // 可审计链（G512 §4）：任务原文、引用证据、操作者、实际处理结果都在 decision 行
  assert.equal(decision.payload.taskText, note);
  assert.deepEqual(decision.payload.evidenceRefs, [{ type: 'coop', index: 0 }]);
  assert.equal(decision.payload.operator, 'local');
  assert.equal(decision.payload.result, 'task_created');
  assert.ok(Number.isInteger(decision.payload.taskId));
  // 无 AI 建议时如实 null，不编造
  assert.equal(decision.payload.aiSuggestion, null);
  // 旧备注保留在 before（撤销依据）
  assert.equal(decision.before.note, '');
  // 备注不批准操作、不标完成（status 仍 open，无归属写入）
  assert.equal(attributionRepo.getItem(item.id).status, 'open');
  assert.equal(attributionRepo.getAttribution(58003), null);

  // 撤销：备注恢复原值；任务行与建议证据保留（F-13：审计链不断裂），decision 仍可回读。
  const undo = await call(base, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(attributionRepo.getItem(item.id).note, '');
  const task = attributionRepo.getProposal(decision.payload.taskId);
  assert.ok(task, '任务行不得被物理删除');
  assert.equal(task.taskText, note, '任务原文保持建立时的事实');
  assert.equal(attributionRepo.getDecision(decisionId).payload.taskText, note);
});
