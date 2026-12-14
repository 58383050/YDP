// 撤销与事务集成用例（492 撤销恢复/审计、493 结论统一事务回滚）：
// 全部经真实 API #2/#4/#5 建立（方案 §7.1 夹具纪律）。断言与原件义务同向：要求「建立/恢复」
// 就断言建立/恢复，要求「不猜/不自动」就断言反例。（自 decisions.test.js 按规则簇拆分，
// 用例文本与断言逐字保留。）
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionServerFixture, startServer, call } from './_fixture.js';
import { registerArtist } from '../../../src/server/identity/binding.js';
import { receive, decide } from './_decide-helpers.js';

test('492 选择即存／撤销真实恢复／不可撤销真实反馈／审计字段与只追加', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '58001', { evidence: [{ type: 'source', sourceId: 'y:58001' }] });
  // (1) 切换合法结论后立即提交保存（无「选择后再点保存」要求）
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: artist, participants: [artist] } });
  assert.equal(res.status, 200);
  const decisionId = res.body.decision.id;
  // (4) 审计字段：操作者、目标、原/新结论、时间在 decision 行
  const decision = attributionRepo.getDecision(decisionId);
  assert.equal(decision.verdict, 'confirm');
  assert.equal(decision.payload.operator, 'local');
  assert.equal(decision.payload.mainArtistId, artist);
  assert.ok(decision.at);
  assert.deepEqual(decision.before.ownership[0].participants, []); // before 快照（原结论状态）
  // (2) 撤销真实恢复：归属行恢复为空、事项回 open
  const undo = await call(base, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(undo.body.restored, true);
  assert.equal(attributionRepo.getAttribution(58001), null);
  assert.equal(attributionRepo.getItem(item.id).status, 'open');
  // 审计只追加：撤销以新行入链，原行不删除
  const chain = attributionRepo.listDecisions(item.id);
  assert.equal(chain.length, 2);
  assert.equal(chain[1].verdict, 'undo');
  assert.equal(chain[1].payload.undoOf, decisionId);
  assert.equal(attributionRepo.getDecision(decisionId).status, 'undone');
  // (3) 已撤销 → 409 not_undoable 真实反馈
  const again = await call(base, `/api/review/decisions/${decisionId}/undo`, { method: 'POST' });
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'not_undoable');
});

test('492 撤销账号绑定：真实解绑恢复（不只改前端显示）', async (t) => {
  const { routes, attributionRepo, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { item } = await receive(base, 'account_ownership', 'u-58002');
  const res = await decide(base, item.id, { verdict: 'confirm', payload: { artistId: artist, platform: 'p', accountUid: 'u-58002' } });
  const accountId = res.body.decision.payload.accountId;
  assert.equal(identityRepo.getAccount(accountId).artist_id, artist);
  const undo = await call(base, `/api/review/decisions/${res.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.deepEqual(identityRepo.listAccountsByPlatformUid('p', 'u-58002'), []); // 绑定真实恢复为未绑定
});

test('482/492 撤销恢复完整作用范围：relink 目标 PID 的快照一并恢复', async (t) => {
  const { routes, attributionRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const { item } = await receive(base, 'source_link', 'y:61002');
  const wrong = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:61002', pid: 61002, correctPid: 61002 } });
  assert.equal(wrong.status, 200);
  const fix = await decide(base, item.id, { verdict: 'confirm', payload: { action: 'relink', yid: 'y:61002', pid: 61002, correctPid: 61003 } });
  assert.equal(fix.status, 200);
  assert.equal(attributionRepo.getAttribution(61003).yid, 'y:61002'); // 新链写入
  const undo = await call(base, `/api/review/decisions/${fix.body.decision.id}/undo`, { method: 'POST' });
  assert.equal(undo.status, 200);
  assert.equal(attributionRepo.getAttribution(61002).yid, 'y:61002'); // 旧 PID 恢复
  assert.equal(attributionRepo.getAttribution(61003), null);           // 目标 PID 恢复原状（原无行则删行）
});

test('492/493 结论统一事务：审计写失败 → 归属与状态一并回滚，无部分提交', async (t) => {
  const { routes, attributionRepo, db, identityRepo } = attributionServerFixture(t);
  const base = await startServer(t, routes);
  const artist = registerArtist(identityRepo);
  const { item } = await receive(base, 'work_owner_pending', '62001', { evidence: [{ type: 'source', sourceId: 'y:62001' }] });
  // 故障注入（测试唯一用途）：决策审计行 INSERT 即 RAISE(ABORT)，模拟审计写失败
  db.exec("CREATE TRIGGER audit_fail BEFORE INSERT ON review_decision BEGIN SELECT RAISE(ABORT, 'audit_failure'); END;");
  const failed = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(failed.status, 500);
  assert.equal(failed.body.error, 'audit_failure');
  // 统一事务：业务写入与审计同生共死——归属、状态、决策链都不得留下部分提交
  assert.equal(attributionRepo.getAttribution(62001), null);
  assert.equal(attributionRepo.getItem(item.id).status, 'open');
  assert.equal(attributionRepo.listDecisions(item.id).length, 0);
  db.exec('DROP TRIGGER audit_fail;');
  const ok = await decide(base, item.id, { verdict: 'confirm', payload: { mainArtistId: artist } });
  assert.equal(ok.status, 200);
  assert.equal(attributionRepo.getAttribution(62001).mainArtistId, artist);
});
