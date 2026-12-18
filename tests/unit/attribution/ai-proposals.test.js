// ai-proposals.js 闸门状态机单元用例（490/491，判据对原件：G-CAND-511/512）。
// 写入路径 0 命中的静态断言见 dependency-direction.test.js；此处验证运行时行为。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture } from '../../integration/attribution/_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { createAiGate } from '../../../src/server/attribution/ai-proposals.js';

function gateWith(fixture, applyDecisionImpl) {
  return createAiGate({
    attributionRepo: fixture.attributionRepo,
    applyDecision: applyDecisionImpl,
    publish: () => {},
  });
}

test('490 备注转 AI 待处理任务：任务唯一入口建 pending_ai 行，任务原文即备注', (t) => {
  const { review, attributionRepo } = attributionFixture(t);
  const { item } = review.receiveItem({ kind: 'work_owner_pending', subjectKey: '13001' });
  review.applyDecision(item.id, { verdict: 'other_note', note: '帮核对该作者其他作品' });
  const task = attributionRepo.latestProposal(item.id);
  assert.equal(task.status, 'pending_ai'); // 无外部 AI 时任务持久待 AI 处理（C11）
  assert.equal(task.taskText, '帮核对该作者其他作品');
});

test('490/491 AI 只做建议：submit 持久化建议文本，不产生归属/绑定副作用', (t) => {
  const fixture = attributionFixture(t);
  let applyCalls = 0;
  const ai = gateWith(fixture, () => { applyCalls += 1; });
  const { item } = fixture.review.receiveItem({ kind: 'work_owner_pending', subjectKey: '14001' });
  fixture.review.applyDecision(item.id, { verdict: 'other_note', note: '待 AI 核对' });
  const taskId = fixture.attributionRepo.latestProposal(item.id).id;
  const { proposal } = ai.submit({
    taskId,
    proposal: { suggestion: '疑似与画师甲同人', scope: '该 PID', evidence: ['y:1'], uncertainty: '低' },
    evidence: [{ kind: 'tag', value: 'x' }],
  });
  assert.equal(proposal.status, 'proposed');
  assert.equal(proposal.id, taskId, '建议写回同一条任务行');
  assert.equal(proposal.taskText, '待 AI 核对', '任务原文保持建立时的事实');
  assert.equal(proposal.proposal.suggestion, '疑似与画师甲同人');
  assert.equal(applyCalls, 0); // 建议阶段零执行（写入路径 0 命中的运行时面）
  assert.equal(fixture.attributionRepo.getAttribution(14001), null); // 不虚构/不写入归属
});

test('491 闸门：批准后才执行；拒绝回待核；已决 409；证据不足保持待核', (t) => {
  const fixture = attributionFixture(t);
  const artist = registerArtist(fixture.identityRepo);
  const applied = [];
  const ai = gateWith(fixture, (itemId, input) => {
    applied.push({ itemId, ...input });
    return { decision: { id: 777 }, item: fixture.attributionRepo.getItem(itemId) };
  });
  const { item } = fixture.review.receiveItem({ kind: 'work_owner_pending', subjectKey: '15001' });
  fixture.review.applyDecision(item.id, { verdict: 'other_note', note: '待 AI' });
  const { proposal } = ai.submit({
    taskId: fixture.attributionRepo.latestProposal(item.id).id,
    proposal: { suggestion: '确认', verdict: 'confirm', payload: { mainArtistId: artist } },
  });
  // 已决后再决 → 409（真实反馈）
  ai.decide(proposal.id, 'approve');
  assert.deepEqual(applied, [{ itemId: item.id, verdict: 'confirm', payload: { mainArtistId: artist } }]);
  assert.equal(fixture.attributionRepo.getProposal(proposal.id).status, 'approved');
  assert.throws(() => ai.decide(proposal.id, 'approve'), (e) => e.status === 409 && e.message === 'already_decided');
  // 审计链：事项 evidence 记录 ai_gate 关联（任务/建议/证据/处理结果）
  const link = fixture.attributionRepo.getItem(item.id).evidence.find((e) => e.type === 'ai_gate');
  assert.equal(link.decisionId, 777);
  // 拒绝回待核
  const { item: item2 } = fixture.review.receiveItem({ kind: 'work_owner_pending', subjectKey: '15002' });
  fixture.review.applyDecision(item2.id, { verdict: 'other_note', note: '待 AI 二' });
  const { proposal: p2 } = ai.submit({
    taskId: fixture.attributionRepo.latestProposal(item2.id).id,
    proposal: { suggestion: '建议拒绝', verdict: 'confirm', payload: {} },
  });
  const rejected = ai.decide(p2.id, 'reject');
  assert.equal(rejected.proposal.status, 'rejected');
  assert.equal(applied.length, 1); // 拒绝路径不执行
  assert.equal(fixture.attributionRepo.getItem(item2.id).status, 'open');
  // 证据不足（applyDecision 抛错）→ 建议保持 proposed 继续待核
  const failing = gateWith(fixture, () => { const e = new Error('missing_correct_pid'); e.status = 400; throw e; });
  const { item: item3 } = fixture.review.receiveItem({ kind: 'source_link', subjectKey: 'y:15003' });
  fixture.review.applyDecision(item3.id, { verdict: 'other_note', note: '改链' });
  const { proposal: p3 } = failing.submit({
    taskId: fixture.attributionRepo.latestProposal(item3.id).id,
    proposal: { suggestion: '改链', verdict: 'confirm', payload: {} },
  });
  assert.throws(() => failing.decide(p3.id, 'approve'), (e) => e.status === 400);
  assert.equal(fixture.attributionRepo.getProposal(p3.id).status, 'proposed');
});

test('491 输入校验：空建议 400、清单外 verdict 400、无效 verdict 不落入状态机', (t) => {
  const fixture = attributionFixture(t);
  const ai = gateWith(fixture, () => { throw new Error('must not be called'); });
  const { item } = fixture.review.receiveItem({ kind: 'work_owner_pending', subjectKey: '16001' });
  // 形状校验先于任务状态：坏建议一律 400（不因任务不存在/已决而报成状态冲突）。
  assert.throws(() => ai.submit({ taskId: 1, proposal: null }), (e) => e.status === 400 && e.message === 'empty_proposal');
  assert.throws(() => ai.submit({ taskId: 1, proposal: { suggestion: '  ' } }), (e) => e.status === 400);
  assert.throws(() => ai.submit({ taskId: 999, proposal: { suggestion: 'x' } }), (e) => e.status === 400 && e.message === 'task_not_found');
  // 已决任务不得再次提交（真实状态冲突）。
  fixture.review.applyDecision(item.id, { verdict: 'other_note', note: '待 AI' });
  const taskId = fixture.attributionRepo.latestProposal(item.id).id;
  ai.submit({ taskId, proposal: { suggestion: '先到' } });
  assert.throws(() => ai.submit({ taskId, proposal: { suggestion: '再来' } }), (e) => e.status === 409 && e.message === 'task_not_pending');
  assert.throws(() => ai.decide(1, 'execute'), (e) => e.status === 400 && e.message === 'invalid_verdict');
});
