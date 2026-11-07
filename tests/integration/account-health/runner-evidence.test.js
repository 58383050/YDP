// M3 探活执行集成测试：临时真库（含 006）+ 本地假平台服务（真实 socket，不 mock）+ 真实域服务。
// 平台侧数据只来自既有身份记录与本地假平台服务，不连真实平台、不用生产凭据（裁定三 / 硬约束 1）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { m3Fixture, seedAccount, call } from './_fixture.js';

test('168 作废审计落库保留旧请求身份与旧请求时间（数据库读回，r3 / FR-M3-04）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  await call(fx.api, `/api/accounts/${acc.accountId}/action`, {
    method: 'POST', body: { action: 'disable' },
  });
  const oldVersion = 0;
  const oldAt = fx.START_MS;             // 旧请求发出的时间
  const deliveredAt = fx.START_MS + 5000; // 结果交付时刻（r2 误把它落库）
  const r = fx.services.runner.deliverResult(
    { accountId: acc.accountId, version: oldVersion, verdict: 'success', at: oldAt },
    { nowMs: deliveredAt },
  );
  assert.equal(r.voided, true);
  // 数据库读回：不只查返回对象
  const rows = fx.db
    .prepare("SELECT at, voided, detail FROM fault_event WHERE event_type = 'voided_audit'")
    .all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].voided, 1);
  assert.equal(rows[0].at, oldAt);            // 旧请求时间可区分
  assert.notEqual(rows[0].at, deliveredAt);
  assert.match(rows[0].detail, new RegExp(`reqVersion=${oldVersion}`)); // 旧请求身份
  assert.match(rows[0].detail, /结果已作废/);
});

test('151 真实 429 + Retry-After 秒数按 30 天排期、请求时间线只一次（r3 / FR-M3-05）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const THIRTY_DAYS_S = 30 * 24 * 60 * 60; // 2592000
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: String(THIRTY_DAYS_S) });
  const before = fx.platform.requests.length;
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.nextDueAt - fx.START_MS, THIRTY_DAYS_S * 1000); // 按明确 Retry-After，非固定 7 天
  assert.notEqual(rec.plan.nextDueAt - fx.START_MS, 7 * DAY_MS);
  assert.equal(fx.platform.requests.length - before, 1); // 时间线：只一次真实请求，不高频重试
});

test('151 429 + Retry-After HTTP 日期按绝对时刻排期（r3 / FR-M3-05）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const at = fx.START_MS + 20 * DAY_MS;
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: new Date(at).toUTCString() });
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.nextDueAt, at); // HTTP 日期解析为绝对排期
});

// ---- r4 整改轮：SR-M3-B09 / SR-M3-B11 ----

test('151 Retry-After 秒数从响应接收时刻起算、请求发出时间只作旧请求审计（r4 / SR-M3-B09）', async (t) => {
  // 注入 fetch 在返回前推进注入时钟 5000ms：模拟响应耗时（RFC 9110：秒数表示收到响应后等待的时长）。
  const fx = await m3Fixture(t, {
    fetchGet: async (url) => {
      fx.setNow(fx.START_MS + 5000);
      return httpGet(url);
    },
  });
  const acc = await seedAccount(fx);
  const THIRTY_DAYS_S = 30 * 24 * 60 * 60;
  fx.platform.set(acc.homepagePath, { status: 429, retryAfter: String(THIRTY_DAYS_S) });
  await fx.services.runner.runProbe({ ...acc });
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  // 排期 = 响应接收时刻（START+5000）+ 30 天；若仍从请求发出时刻起算则为 START + 30 天（缺陷行为）。
  assert.equal(rec.plan.nextDueAt, fx.START_MS + 5000 + THIRTY_DAYS_S * 1000);
  assert.equal(fx.platform.requests.length, 1); // 时间线不变：只一次真实请求
});

test('149 不确定结果的原观察持久保留、重启读回可区分 403 与 429（r4 / SR-M3-B11）', async (t) => {
  const fx = await m3Fixture(t);
  const a = await seedAccount(fx, { accountUid: 'u-403' });
  const b = await seedAccount(fx, { accountUid: 'u-429' });
  fx.platform.set(a.homepagePath, { status: 403 });
  fx.platform.set(b.homepagePath, { status: 429 });
  await fx.services.runner.runProbe({ ...a });
  await fx.services.runner.runProbe({ ...b });
  // 重启后读回：新建 repository 指向同一库；原观察（状态码/分类原因/请求时间）随计划持久保留。
  const reopened = createAccountHealthRepository(fx.db);
  const oa = reopened.getRecord(a.accountId).plan.lastObservation;
  const ob = reopened.getRecord(b.accountId).plan.lastObservation;
  assert.equal(oa.status, 403);
  assert.equal(ob.status, 429);
  assert.equal(oa.reason, 'throttled');
  assert.equal(ob.reason, 'throttled');
  assert.equal(oa.at, fx.START_MS); // 请求发出时间可核查
  assert.notDeepEqual(oa, ob); // 可区分 403 与 429
  // 健康域四表读回：不确定不建故障、无人工动作；观察与计划都在 account_check。
  assert.equal(reopened.getFaultState().faults.length, 0);
  assert.equal(reopened.getFaultState().events.length, 0);
  assert.equal(reopened.listActions(a.accountId).length, 0);
  assert.equal(reopened.getRecord(a.accountId).plan.lastVerdict, 'uncertain');
});

// ---- r7 整改轮：SR-M3-B19 响应头已返回、正文停滞时超时未生效 ----

// 看门狗：正文停滞缺陷下探活可能长期不收口，用它先失败并给出行内原因（修后不可达）。
function settleGuard(ms = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('探活未在超时时限内收口：响应头已到但正文停滞时 timeoutMs 未约束正文读取')),
      ms,
    );
    timer.unref?.();
  });
}

test('149/151 响应头已到、正文停滞时按 timeoutMs 收口、原观察持久、按既有 7 天规则排期（r7 / SR-M3-B19）', async (t) => {
  // 真实 httpGet（唯一出网点）注入 timeoutMs:50；本地假平台真实 socket：头+部分正文后不结束。
  const fx = await m3Fixture(t, { fetchGet: (url) => httpGet(url, { timeoutMs: 50 }) });
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, {
    stallBody: true,
    body: 'partial-profile',
    accountUid: acc.accountUid,
    pageKind: 'profile',
    isHomepage: true,
  });

  // 唯一出网点直接观测：请求在 timeoutMs 量级内收口，归类 timeout（非 read_failed）。
  const obsStart = Date.now();
  const obs = await Promise.race([
    httpGet(`${fx.platform.baseUrl}${acc.homepagePath}`, { timeoutMs: 50 }),
    settleGuard(),
  ]);
  const obsMs = Date.now() - obsStart;
  assert.equal(obs.ok, false);
  assert.equal(obs.errorKind, 'timeout');
  assert.ok(obsMs < 2000, `httpGet 应按 timeoutMs 量级收口，实际 ${obsMs}ms`);

  // 全链路：runProbe 收口 → uncertain → lastObservation 持久 → 7 天复检排期。
  const probeStart = Date.now();
  const r = await Promise.race([fx.services.runner.runProbe({ ...acc }), settleGuard()]);
  const probeMs = Date.now() - probeStart;
  assert.ok(probeMs < 2000, `探活应按 timeoutMs 量级收口，实际 ${probeMs}ms`);
  const rec = fx.services.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.lastVerdict, 'uncertain');
  assert.equal(rec.plan.lastObservation.status, 200);
  assert.equal(rec.plan.lastObservation.reason, 'transient_or_throttled');
  assert.equal(rec.plan.nextDueAt - fx.START_MS, 7 * DAY_MS); // 无 Retry-After：既有 7 天复检规则
  assert.equal(fx.services.repo.getFaultState().faults.length, 0); // 不确定不建故障
  // 重启读回：原观察随计划持久保留（149）。
  const reopened = createAccountHealthRepository(fx.db);
  assert.equal(reopened.getRecord(acc.accountId).plan.lastVerdict, 'uncertain');
  assert.equal(reopened.getRecord(acc.accountId).plan.lastObservation.reason, 'transient_or_throttled');
  assert.equal(reopened.getRecord(acc.accountId).plan.nextDueAt, rec.plan.nextDueAt);
});

test('149 正文读到一半被切断（非 abort 的读错误）保持 read_failed 分类（r7 / SR-M3-B19）', async (t) => {
  const fx = await m3Fixture(t, { fetchGet: (url) => httpGet(url, { timeoutMs: 5000 }) });
  const acc = await seedAccount(fx);
  fx.platform.set(acc.homepagePath, { abortBody: true, body: 'partial' });
  // 唯一出网点直接观测：非 abort 的读错误保持 read_failed，不冒充 timeout（SR-M3-B19 分类边界）。
  const obs = await httpGet(`${fx.platform.baseUrl}${acc.homepagePath}`, { timeoutMs: 5000 });
  assert.equal(obs.ok, false);
  assert.equal(obs.errorKind, 'read_failed');
  // 全链路仍走 149/173 不确定路径：不建故障、不误判成功。
  const r = await fx.services.runner.runProbe({ ...acc });
  assert.equal(r.record.plan.lastVerdict, 'uncertain');
  assert.equal(r.record.plan.lastObservation.reason, 'transient_or_throttled');
  assert.equal(fx.services.repo.getFaultState().faults.length, 0);
});
