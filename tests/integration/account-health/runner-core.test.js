// M3 探活执行集成测试：临时真库（含 006）+ 本地假平台服务（真实 socket，不 mock）+ 真实域服务。
// 平台侧数据只来自既有身份记录与本地假平台服务，不连真实平台、不用生产凭据（裁定三 / 硬约束 1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';
import { openIssuesFor } from '../../../src/server/account-health/faults.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { m3Fixture, fakePlatform, seedAccount, profileReply, call } from './_fixture.js';

test('152/166 可信主页 404 归并单一主待办并留逐次事件历史（本地假平台真实 socket）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await fx.services.runner.runProbe({ ...acc });
  await fx.services.runner.runProbe({ ...acc });
  const st = fx.services.repo.getFaultState();
  assert.equal(st.faults.filter((f) => f.accountId === acc.accountId && f.state === 'open').length, 1);
  assert.deepEqual(st.events.filter((e) => e.eventType === '404').map((e) => e.voided), [0, 0]);
  assert.equal(fx.platform.requests.length, 2); // 两次真实 socket 请求，各归并为一个主待办
});

test('148/165 后台核验成功恢复隐藏按钮、只关当次主页故障、无额外通知或新待办', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await fx.services.runner.runProbe({ ...acc });
  // 另一独立故障不得被恢复吞掉
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', kind: 'identity_pending', at: fx.START_MS,
  });
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'active'); // 按钮重现（非 normal，不触发 167 人工冷却）
  assert.equal(rec.plan.nextDueAt, 0); // 旧停用轮询结束
  const st = fx.services.repo.getFaultState();
  assert.deepEqual(openIssuesFor(st, acc.accountId), [`acct:${acc.accountId}:identity_pending`]);
  assert.equal(st.events.filter((e) => e.eventType === '404').length, 2); // 无新增 404 告警
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 0); // 无人工处置日志 = 无新待办
  // panel-changed 是状态变更事件（供前端重取），不是恢复通知或新待办。
  assert.ok(fx.published.every((p) => p.type === 'panel-changed'));
});

test('149/151/173 不确定/暂态结果不推进阶段、不建故障、计划 7 天复检且重启可读回', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 429 });
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.stage, 0);
  assert.equal(rec.plan.nextDueAt - fx.START_MS, 7 * DAY_MS);
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
  // 重启后读回：新建 repository 指向同一 db 文件，计划仍持久保留。
  const reopened = createAccountHealthRepository(fx.db);
  assert.equal(reopened.getRecord(acc.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(reopened.getRecord(acc.accountId).plan.nextDueAt, rec.plan.nextDueAt);
});

test('159/160/164/168 人工状态变更后旧在途结果作废、仅留含账号关联的作废审计', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  const beforeDisable = fx.services.repo.getRecord(acc.accountId);
  assert.equal(beforeDisable.version, 1);
  const r = fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'success', at: fx.START_MS,
  });
  assert.equal(r.voided, true);
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.state, 'disabled'); // 按钮不重现
  assert.equal(rec.version, 1); // 停用计划未删
  const st = fx.services.repo.getFaultState();
  const audit = st.events.filter((e) => e.eventType === 'voided_audit');
  assert.equal(audit.length, 1);
  assert.equal(audit[0].voided, 1);
  assert.match(audit[0].detail, new RegExp(`acct:${acc.accountId}:`)); // 账号关联
  assert.match(audit[0].detail, /结果已作废/); // 作废原因
  assert.equal(st.faults.length, 0); // 旧 404/旧结果不重触发处理
});

test('164 旧轮次仍未恢复结果也不得覆盖新停用、不得新建 404 待办', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  const r = fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  assert.equal(r.voided, true);
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
});

test('167/169/171 人工正常后 24 小时滚动冷却暂停专门可用性核验，到期只恢复资格', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  const before = fx.platform.requests.length;
  const r1 = await fx.services.runner.runProbe({ ...acc });
  assert.equal(r1.skipped, 'cooldown');
  assert.equal(fx.platform.requests.length, before); // 24 小时内新发起的专门核验被暂停
  fx.setNow(fx.START_MS + 24 * 60 * 60 * 1000);
  const r2 = await fx.services.runner.runProbe({ ...acc });
  assert.notEqual(r2.skipped, 'cooldown');
  assert.equal(fx.platform.requests.length - before, 1); // 显式调用才发一次，非到点强制探测
});

test('150 离线跨多个节点后单次补检只发一个请求，不补发每个过期节点', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  fx.setNow(fx.START_MS + 240 * DAY_MS); // 跨过 30/90/210 多个正式检查点
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  const before = fx.platform.requests.length;
  await fx.services.runner.runProbe({ ...acc });
  assert.equal(fx.platform.requests.length - before, 1);
  // 启动瞬间大量账号节流的具体计算为原件 PENDING（本批不填），只验「单次补检一次」。
});

test('155 同一官方域名内合法跳转允许，跨域名迁移保持不确定（真实 302）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, {
    status: 302,
    redirectTo: `${fx.platform.baseUrl}${acc.homepagePath}/home`,
  });
  fx.platform.set(`${acc.homepagePath}/home`, profileReply(acc.accountUid));
  const sameDomain = await fx.services.runner.runProbe({ ...acc });
  assert.equal(sameDomain.record.plan.lastVerdict, 'success');

  const fx2 = await m3Fixture(t);
  const acc2 = await seedAccount(fx2);
  const second = await fakePlatform(t);
  fx2.platform.set(acc2.homepagePath, { status: 302, redirectTo: `${second.baseUrl}${acc2.homepagePath}` });
  second.set(acc2.homepagePath, profileReply(acc2.accountUid));
  const crossDomain = await fx2.services.runner.runProbe({ ...acc2 });
  assert.equal(crossDomain.record.plan.lastVerdict, 'uncertain');
});

test('158 P/Y/D 三平台各自独立核验（本地假平台真实 socket）', async (t) => {
  const fx = await m3Fixture(t);
  for (const [platform, accountUid] of [['p', 'px-1'], ['y', 'yd-2'], ['d', 'db-3']]) {
    const acc = await seedAccount(fx, { platform, accountUid });
    fx.platform.set(acc.homepagePath, profileReply(accountUid));
    const r = await fx.services.runner.runProbe({ ...acc });
    assert.equal(r.record.plan.lastVerdict, 'success', platform);
  }
});

test('173 暂态异常不进入人工故障处理、不标故障色', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { status: 429 });
  await fx.services.runner.runProbe({ ...acc });
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.lastVerdict, 'uncertain');
});

test('560 归档复查低频内置周期、检查失败只留痕不影响主流程', async (t) => {
  const fx = await m3Fixture(t);
  fx.platform.set('/profile/p/a1', profileReply('a1'));
  fx.platform.set('/profile/p/a2', { status: 429 }); // 无法得出结论的检查
  const r = await fx.services.runner.checkArchivedAccounts(
    [
      { accountId: 1, platform: 'p', accountUid: 'a1', lastCheckedAt: 0 },
      { accountId: 2, platform: 'p', accountUid: 'a2', lastCheckedAt: 0 },
      { accountId: 3, platform: 'p', accountUid: 'a3', lastCheckedAt: fx.START_MS }, // 未到周期，跳过
    ],
    { nowMs: fx.START_MS },
  );
  assert.ok(r.intervalMs >= 30 * DAY_MS);
  assert.deepEqual(r.decisions, [{ accountId: 1, action: 'unarchive' }]);
  assert.equal(r.traces.length, 1); // 检查失败/不确定只留痕
  assert.equal(r.traces[0].accountId, 2);
  assert.equal(r.decisions.some((d) => d.accountId === 3), false); // 低频周期未到不检查
});

test('172 两处读同一份故障状态即同步、仅消除该已解决故障', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const readerA = createAccountHealthRepository(fx.db);
  const readerB = createAccountHealthRepository(fx.db);
  assert.deepEqual(readerA.getFaultState().faults, readerB.getFaultState().faults);
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  await fx.services.runner.runProbe({ ...acc });
  const a = readerA.getFaultState();
  const b = readerB.getFaultState();
  assert.deepEqual(a.faults, b.faults); // 两侧同步
  assert.equal(a.faults[0].state, 'resolved');
});

test('144 故障归属具体账号、不染同画师其他账号', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const other = await seedAccount(fx, { platform: 'y', accountUid: 'uid-other' });
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  await fx.services.runner.runProbe({ ...acc });
  const st = fx.services.repo.getFaultState();
  assert.equal(st.faults.filter((f) => f.accountId === acc.accountId).length, 1);
  assert.equal(st.faults.filter((f) => f.accountId === other.accountId).length, 0);
});

// ---- r3 整改轮：一审 FR-M3-04 / FR-M3-05 的区分能力反例（先在 r2 代码上真 FAIL） ----
