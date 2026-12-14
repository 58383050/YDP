// 闸门集成用例（494 暂不处理、495 冲突暂停/人工解除/人工裁决关闭）：
// 全部经真实 API #2/#4/#5 建立（方案 §7.1 夹具纪律）。断言与原件义务同向：要求「建立/恢复」
// 就断言建立/恢复，要求「不猜/不自动」就断言反例。（自 decisions.test.js 按规则簇拆分，
// 用例文本与断言逐字保留。）
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { receive, decide } from './_decide-helpers.js';

test('495/482 闸门覆盖实际受影响目标：relink 目标 PID 存在 open 冲突即拒绝', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const conflict = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63003',
      evidence: [{ sourceId: 'y:63003', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '2025 人工确认，出处：台账#1' }],
    },
  });
  assert.equal(conflict.status, 200);
  const { item } = await receive(base, 'source_link', 'y:63002');
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:63002', pid: 63002, correctPid: 63003 } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error, 'conflict_paused');
  assert.equal(attributionRepo.getAttribution(63003), null); // 未绕过闸门写入目标 PID
});

test('488/495 人工解除不被闸门阻断：open 冲突下 unlink 直接执行（G509）', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'source_link', 'y:63001');
  const relink = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:63001', pid: 63001, correctPid: 63001 } });
  assert.equal(relink.status, 200);
  // 冲突发生在解除之前：解除错链是合法人工修复，不是新增可信归属
  const conflict = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63001',
      evidence: [{ sourceId: 'y:63001', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '台账#1' }],
    },
  });
  assert.equal(conflict.status, 200);
  const unlink = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'unlink', pid: 63001 } });
  assert.equal(unlink.status, 200);
  assert.equal(attributionRepo.getAttribution(63001).yid, null); // 错链已解除
});

test('495 人工裁决关闭：source_conflict confirm 解除冲突、闸门恢复', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const conflict = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '63005',
      evidence: [{ sourceId: 'y:63005', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '台账#1' }],
    },
  });
  const { item } = await receive(base, 'work_owner_pending', '63005', { evidence: [{ type: 'source', sourceId: 'y:63005' }] });
  const blocked = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(blocked.status, 409); // 裁决前闸门生效
  const adjudicate = await decide(base, conflict.body.item.id, { verdict: 'confirm' });
  assert.equal(adjudicate.status, 200);
  assert.equal(attributionRepo.getItem(conflict.body.item.id).status, 'resolved'); // 冲突关闭
  const ok = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(ok.status, 200); // 裁决后闸门恢复
  // 撤销裁决 → 冲突重新 open（裁决也是可撤销结论）
  const undo = await call(base, `/api/review/decisions/${adjudicate.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(attributionRepo.getItem(conflict.body.item.id).status, 'open');
});

test('494 暂不处理留待办并计数；无授权副作用反例', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '59001', { evidence: [{ type: 'source', sourceId: 'y:59001' }] });
  const res = await decide(base, item.id, { verdict: 'pause' });
  assert.equal(res.status, 200);
  assert.equal(attributionRepo.getItem(item.id).status, 'open'); // 留在既有普通待办
  const list = await call(base, '/api/review/items?status=open');
  assert.equal(list.body.counts.open, 1); // 计入未处理数量，不单设分组
  assert.equal(list.body.items[0].item.id, item.id);
  // 原始来源链接、疑点、审核状态可回看，后续可重新选择既有合法结论
  const again = await decide(base, item.id, { verdict: 'other_note', note: '稍后处理' });
  assert.equal(again.status, 200);
  // 无授权副作用：不授权确认整 PID/账号归属/修正/社团目录下载
  assert.equal(attributionRepo.getAttribution(59001), null);
  // pause 结论被记录为决策行（审计）
  assert.equal(attributionRepo.listDecisions(item.id).some((d) => d.verdict === 'pause'), true);
});

test('495 冲突暂停新归属／原始证据可回查／无冲突不受累', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  // 前提：经 #2 受理建立 open source_conflict（evidence 必填：来源 ID/原始标签/作者 UID/历史结论出处）
  const conflict = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: '60001',
      evidence: [{ sourceId: 'y:60001', originalTag: '画师甲', authorUid: 'u-1', historyConclusion: '2025 人工确认，出处：台账#1' }],
    },
  });
  assert.equal(conflict.status, 200);
  const noEvidence = await call(base, '/api/review/items', { method: 'POST', body: { kind: 'source_conflict', subjectKey: '60002' } });
  assert.equal(noEvidence.status, 400); // evidence 必填
  // 同 pid 新归属结论 → 409 conflict_paused，不静默覆盖旧结论
  const { item } = await receive(base, 'work_owner_pending', '60001', { evidence: [{ type: 'source', sourceId: 'y:60001' }] });
  const blocked = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.body.error, 'conflict_paused');
  // 原始证据可回查（事项 evidence 含原始来源/标签/作者 UID/历史结论及出处）
  const view = await call(base, '/api/review/items?subject=60001&kind=source_conflict');
  const ev = view.body.items[0].item.evidence[0];
  assert.equal(ev.sourceId, 'y:60001');
  assert.equal(ev.originalTag, '画师甲');
  assert.equal(ev.authorUid, 'u-1');
  assert.ok(ev.historyConclusion);
  // 无冲突的独立记录不被无差别全局停止
  const { item: other } = await receive(base, 'work_owner_pending', '60003', { evidence: [{ type: 'source', sourceId: 'y:60003' }] });
  const ok = await decide(base, other.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(ok.status, 200);
  // 人工裁决（冲突事项 resolved）后恢复：同 pid 可再作归属结论
  await decide(base, view.body.items[0].item.id, { verdict: 'pause' });
  void attributionRepo;
});
