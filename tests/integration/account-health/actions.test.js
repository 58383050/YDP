// M3 人工处置 HTTP 端点集成测试：真实 /api（createHandler）+ 临时真库。
// 裁定三：界面写/读操作不触发网络请求，只读本地记录（notes[13] 第 3 条）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { openIssuesFor, faultsForAccount } from '../../../src/server/account-health/faults.js';
import { m3Fixture, seedAccount, profileReply, call } from './_fixture.js';

test('145/154/161/162/163/170 人工停用/正常端点先持久化后改状态、幂等', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const r1 = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.applied, true);
  assert.equal(r1.body.state, 'disabled');
  assert.equal(r1.body.version, 1);
  assert.equal(r1.body.nextDueAt, fx.START_MS + 30 * DAY_MS);
  const r2 = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(r2.body.applied, false);
  assert.equal(r2.body.reason, 'already_disabled');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.anchorAt, fx.START_MS); // 停用时刻未重置
  const r3 = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r3.body.applied, true);
  assert.equal(r3.body.state, 'normal');
  assert.equal(r3.body.nextDueAt, 0); // 旧停用轮询结束
});

test('160/172 界面写/读操作不触发网络请求、只读本地记录（裁定三）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, profileReply(acc.accountUid));
  const before = fx.platform.requests.length;
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  const snap = JSON.stringify(fx.services.repo.getRecord(acc.accountId));
  const g = await call(fx.api, `/api/accounts/${acc.accountId}/faults`);
  assert.equal(g.status, 200);
  assert.equal(fx.platform.requests.length, before); // 零出网（只读写本地库）
  assert.equal(JSON.stringify(fx.services.repo.getRecord(acc.accountId)), snap); // GET 只读快照不变
});

test('170 已正常且无新待办不可重复提交正常、不刷新 24 小时冷却', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  const first = fx.services.repo.getRecord(acc.accountId);
  fx.setNow(fx.START_MS + 1000);
  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'already_normal');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, first.plan.normalSince);
});

test('145 停用后人工正常不额外发恢复提示或新待办', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'disable' } });
  const faultsBefore = fx.services.repo.getFaultState().faults.length;
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, { method: 'POST', body: { action: 'normal' } });
  assert.equal(fx.services.repo.getFaultState().faults.length, faultsBefore); // 无新故障待办
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 2); // 仅两条人工处置日志
  // publish 的是 panel-changed 状态变更事件（§5.2 供前端重取），不是恢复通知。
  assert.ok(fx.published.every((p) => p.type === 'panel-changed'));
});

test('162 无效 action 与无效 id 返回 400，不改本地记录', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const snap = JSON.stringify(fx.services.repo.getRecord(acc.accountId));
  const bad = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'bogus' },
  });
  assert.equal(bad.status, 400);
  const badId = await call(fx.api, '/api/accounts/0/action', {
    method: 'POST', body: { action: 'disable' },
  });
  assert.equal(badId.status, 400);
  assert.equal(JSON.stringify(fx.services.repo.getRecord(acc.accountId)), snap);
});

test('172 GET faults 只读返回该账号故障（两处入口读同一份状态）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const g = await call(fx.api, `/api/accounts/${acc.accountId}/faults`);
  assert.equal(g.status, 200);
  assert.equal(g.body.faults.length, 1);
  assert.equal(g.body.faults[0].accountId, acc.accountId);
  assert.equal(g.body.faults[0].issue, `acct:${acc.accountId}:homepage_404`);
});

// ---- r2 裁定补丁轮：开放项 1（G-CAND-170 seq 163）闭合后的三组验收用例 ----

test('163 人工正常提交成功清除当次 open 故障、按既有规则落账（r2 / 172 同故障 ID）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const issue = `acct:${acc.accountId}:homepage_404`;
  // 当次可信 404 故障：经既有 F13 路径进入处理区（版本 0）。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), [issue]);

  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.applied, true);
  assert.equal(r.body.state, 'normal');

  const after = fx.services.repo.getFaultState();
  // (a) 当次 open 故障清除：按同一共享故障 ID 落为已解决，不删除、不写白名单。
  assert.deepEqual(openIssuesFor(after, acc.accountId), []);
  assert.equal(faultsForAccount(after, acc.accountId).find((f) => f.issue === issue).state, 'resolved');
  // fault 状态按既有规则落账：追加 resolved 事件，历史 404 事件只增不改、不删。
  assert.equal(after.events.filter((e) => e.eventType === '404').length, 1);
  assert.equal(after.events.filter((e) => e.eventType === 'resolved').length, 1);
  // 旧停用轮询结束、人工处置日志只此一条。
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.nextDueAt, 0);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 1);
});

test('163 人工正常清除后新可信 404 仍重新进入处理区、不写永久白名单（r2 / seq 163 末段反例）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), []);

  // 此后新的可信 404：按当前账号状态版本交付（旧轮次结果作废另案），仍走既有 F13 路径。
  const version = fx.services.repo.getRecord(acc.accountId).version;
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version, verdict: 'still_not_recovered', at: fx.START_MS + 1000,
  });
  const st = fx.services.repo.getFaultState();
  // (b) 反例：若此前正常裁决被当成永久白名单，此处应为空；实际重新进入处理区。
  assert.deepEqual(openIssuesFor(st, acc.accountId), [`acct:${acc.accountId}:homepage_404`]);
  assert.equal(fx.services.repo.countOpenFaults(acc.accountId, 'homepage_404'), 1);
  // 历史 404 / resolved 事件只追加、不删；故障状态仍为单一事实源，无白名单字段。
  assert.equal(st.events.filter((e) => e.eventType === '404').length, 2);
  assert.equal(st.events.filter((e) => e.eventType === 'resolved').length, 1);
});

test('170 已正常且无新待办不得重复提交正常、24h 冷却不刷新（r2 清除当次故障后幂等）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const first = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(first.body.applied, true);
  const normalSince = fx.services.repo.getRecord(acc.accountId).plan.normalSince;
  assert.equal(normalSince, fx.START_MS);
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), []); // 无新待办

  fx.setNow(fx.START_MS + 1000);
  const second = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  // (c) 幂等：再次提交正常被拒；24h 冷却截止时间不刷新、状态版本不推进、无新处置日志。
  assert.equal(second.body.applied, false);
  assert.equal(second.body.reason, 'already_normal');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, normalSince);
  assert.equal(fx.services.repo.getRecord(acc.accountId).version, first.body.version);
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), []);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, 1);
});

// ---- r4 整改轮：SR-M3-B08 区分新出现的待办与此前已存在且仍保留的独立问题 ----

test('170 同账号保留的独立问题不构成新待办、不得借其重复提交正常或刷新冷却（r4 / SR-M3-B08）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const homeIssue = `acct:${acc.accountId}:homepage_404`;
  const identityIssue = `acct:${acc.accountId}:identity_pending`;
  // 同账号主页故障与身份待确认并存：首次「正常」解决主页故障、保留身份问题（163/172 同口径）。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: fx.START_MS,
  });
  const first = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(first.body.applied, true);
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), [identityIssue]);
  const before = {
    record: fx.services.repo.getRecord(acc.accountId),
    faults: fx.services.repo.getFaultState(),
    actions: fx.services.repo.listActions(acc.accountId).length,
  };

  // 一小时后再次提交：无新出现的主页故障待办（身份问题是此前已存在且仍保留的独立问题），
  // 不得再次成功提交「正常」，也不得刷新 24 小时冷却截止时间（seq 170）。
  fx.setNow(fx.START_MS + 60 * 60 * 1000);
  const second = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(second.body.applied, false);
  assert.equal(second.body.reason, 'already_normal');
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, before.record.plan.normalSince);
  assert.equal(fx.services.repo.getRecord(acc.accountId).version, before.record.version);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, before.actions);
  assert.deepEqual(
    openIssuesFor(fx.services.repo.getFaultState(), acc.accountId),
    openIssuesFor(before.faults, acc.accountId),
  );

  // 反例面：此后新的可信 404（按当前版本交付）重进处理区后，「正常」重新可用（seq 163 末段不破坏）。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: before.record.version, verdict: 'still_not_recovered',
    at: fx.START_MS + 60 * 60 * 1000 + 1000,
  });
  assert.deepEqual(openIssuesFor(fx.services.repo.getFaultState(), acc.accountId), [homeIssue, identityIssue].sort());
  const third = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(third.body.applied, true);
  assert.equal(fx.services.repo.getRecord(acc.accountId).plan.normalSince, fx.START_MS + 60 * 60 * 1000);
});

// ---- r3 整改轮：一审 FR-M3-01 / FR-M3-02 的区分能力反例（先在 r2 代码上真 FAIL） ----

test('163/172 同账号两个 open 故障时人工正常仅解决当次主页故障、另一故障保持 open（r3 / FR-M3-01）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const homeIssue = `acct:${acc.accountId}:homepage_404`;
  const identityIssue = `acct:${acc.accountId}:identity_pending`;
  // 同账号两个 open 故障：本域当次主页故障 + 独立的账号关联/身份待确认。
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered',
    kind: 'identity_pending', at: fx.START_MS,
  });
  assert.deepEqual(
    openIssuesFor(fx.services.repo.getFaultState(), acc.accountId).sort(),
    [homeIssue, identityIssue].sort(),
  );

  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  assert.equal(r.body.applied, true);
  const after = fx.services.repo.getFaultState();
  const home = faultsForAccount(after, acc.accountId).find((f) => f.issue === homeIssue);
  const identity = faultsForAccount(after, acc.accountId).find((f) => f.issue === identityIssue);
  assert.equal(home.state, 'resolved');  // 仅清除当次已解决故障（seq 163）
  assert.equal(identity.state, 'open');  // 同账号不同故障继续保留（seq 172）
  assert.deepEqual(openIssuesFor(after, acc.accountId), [identityIssue]);
});

test('162 故障清除失败时 state/version/故障/动作日志四者全回旧值（r3 / FR-M3-02）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  fx.services.runner.deliverResult({
    accountId: acc.accountId, version: 0, verdict: 'still_not_recovered', at: fx.START_MS,
  });
  const before = {
    record: JSON.stringify(fx.services.repo.getRecord(acc.accountId)),
    faults: JSON.stringify(fx.services.repo.getFaultState()),
    actions: fx.services.repo.listActions(acc.accountId).length,
    events: fx.db.prepare('SELECT COUNT(*) AS n FROM fault_event').get().n,
  };
  // 注入故障清除失败：账号状态、人工动作、当次故障解决必须同一事务回滚，不留半持久化。
  const original = fx.services.repo.putFaultState;
  fx.services.repo.putFaultState = () => { throw new Error('injected_fault_clear_failed'); };
  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'normal' },
  });
  fx.services.repo.putFaultState = original;

  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'save_failed');
  assert.equal(r.body.state, 'active');  // 如实反馈失败、返回旧状态，不谎称成功
  assert.equal(r.body.version, 0);
  // 四者全回旧值（数据库读回）
  assert.equal(JSON.stringify(fx.services.repo.getRecord(acc.accountId)), before.record);
  assert.equal(JSON.stringify(fx.services.repo.getFaultState()), before.faults);
  assert.equal(fx.services.repo.listActions(acc.accountId).length, before.actions);
  assert.equal(fx.db.prepare('SELECT COUNT(*) AS n FROM fault_event').get().n, before.events);
});

// ---- r5 整改轮：SR-M3-B15 保存失败真实原因经既有返回路径可读 ----

test('162 保存失败真实原因经既有返回路径可读（detail = 持久化边界抛出的失败）（r5 / SR-M3-B15）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  // 注入持久化边界真实失败（与 SQLite RAISE 同语义的抛错）；回滚与视觉不变由 FR-M3-02 用例承载。
  const original = fx.services.repo.putRecord;
  fx.services.repo.putRecord = () => { throw new Error('review_disk_failure'); };
  const r = await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  fx.services.repo.putRecord = original;
  assert.equal(r.status, 200);
  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'save_failed');
  assert.match(r.body.detail, /review_disk_failure/); // 真实失败原因不再被丢弃（162 反馈失败原因）
  assert.equal(fx.services.repo.getRecord(acc.accountId).state, 'active'); // 旧状态保留
});
