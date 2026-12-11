// 146（G-CAND-153）停用探活节奏 1→2→4→4…：走生产调度链
// createAccountHealthServices → runDueProbes / startProbeScheduler，不直调纯函数。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAccountHealthServices,
} from '../../../src/server/account-health/routes.js';
import { createProbeScheduler } from '../../../src/server/account-health/scheduler.js';
import { DAY_MS } from '../../../src/server/account-health/probe-plan.js';
import { m3Fixture, seedAccount, call } from '../account-health/_fixture.js';

// 生产组合根：identityAccounts 提供调度对象清单（_fixture 默认实例未注入身份清单）。
function healthOver(fx, now, extra = {}) {
  return createAccountHealthServices({
    db: fx.db,
    clock: () => now.v,
    publish: (detail) => fx.published.push({ type: 'panel-changed', detail }),
    baseUrl: fx.platform.baseUrl,
    accountOf: (id) => fx.identityRepo.getAccount(id),
    identityAccounts: () => fx.identityRepo.listAllAccounts(),
    // 与生产组合根同一范围约束：archive_confirmed 事件＝永久退出自动检查。
    archiveConfirmedOf: (id) => fx.identityRepo.listEvents('archive_confirmed')
      .some((event) => event.subject === `account:${id}`),
    ...extra,
  });
}

async function disable(fx, accountId) {
  const { status, body } = await call(fx.api, `/api/accounts/${accountId}/action`, {
    method: 'POST',
    body: { action: 'disable' },
  });
  assert.equal(status, 200);
  assert.equal(body.applied, true);
}

test('146 到点只探一次，档位 1→2→4→4 月逐档推进', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });

  // 第一个节点：停用后 30 天
  now.v = fx.START_MS + 30 * DAY_MS;
  let traces = await health.runDueProbes();
  assert.equal(fx.platform.requests.length, 1, '到点只发一次请求');
  assert.equal(traces.length, 1);
  assert.equal(traces[0].catchup, false);
  let rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.stage, 1);
  assert.equal(rec.plan.nextDueAt, now.v + 60 * DAY_MS, '第二档 2 个月');

  // 同一时刻重复调度不再发请求（到点只探一次）
  await health.runDueProbes();
  assert.equal(fx.platform.requests.length, 1);

  // 第二个节点：再 60 天
  now.v += 60 * DAY_MS;
  await health.runDueProbes();
  rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.stage, 2);
  assert.equal(rec.plan.nextDueAt, now.v + 120 * DAY_MS, '第三档 4 个月');

  // 第四个节点起永久 4 个月，不再翻倍
  now.v += 120 * DAY_MS;
  await health.runDueProbes();
  rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.stage, 3);
  assert.equal(rec.plan.nextDueAt, now.v + 120 * DAY_MS);
  assert.equal(fx.platform.requests.length, 3);
});

test('146 调度器启动即补检一次（应用重启后到点立即探）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  now.v = fx.START_MS + 30 * DAY_MS;
  const scheduler = createProbeScheduler({
    repo: health.repo,
    runner: health.runner,
    accountsOf: () => fx.identityRepo.listAllAccounts(),
    clock: () => now.v,
  });
  const { stop, first } = scheduler.start();
  t.after(stop);
  await first;
  assert.equal(fx.platform.requests.length, 1);
  assert.equal(health.repo.getRecord(acc.accountId).plan.stage, 1);
});

test('146 生产启动入口：组合根显式补检一次＋定时器只负责后续节拍（与 startup-jobs 同一装配）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  now.v = fx.START_MS + 30 * DAY_MS;

  // 与 wiring/startup-jobs.js 完全相同的两步：显式补检 + 只装节拍定时器。
  await health.runDueProbes();
  const { stop } = health.startProbeScheduler({ immediate: false });
  t.after(stop);
  assert.equal(fx.platform.requests.length, 1, '启动补检只发一次请求');
  assert.equal(health.repo.getRecord(acc.accountId).plan.stage, 1);
});

test('146/151 同一账号在首个响应返回前不重复发请求（在途约束）', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  now.v = fx.START_MS + 30 * DAY_MS;

  // 未完成的 runner：首个 runProbe 挂起，第二次调度必须跳过同一账号。
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const runner = {
    async runProbe(args, ctx) {
      await gate;
      return health.runner.runProbe(args, ctx);
    },
  };
  const scheduler = createProbeScheduler({
    repo: health.repo,
    runner,
    accountsOf: () => fx.identityRepo.listAllAccounts(),
    homepageUrlOf: (account) => `${fx.platform.baseUrl}/profile/${account.platform}/${account.accountUid}`,
    clock: () => now.v,
  });
  const first = scheduler.runDue();
  const second = scheduler.runDue();
  release();
  await Promise.all([first, second]);
  assert.equal(fx.platform.requests.length, 1, '首个响应前同一账号只记录一次请求');
});

test('145/560 已确认归档账号不进入例行探活范围', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const health = healthOver(fx, now);
  await disable(fx, acc.accountId);
  fx.platform.set(acc.homepagePath, { status: 404, isHomepage: true });
  now.v = fx.START_MS + 30 * DAY_MS;
  // 身份域确认归档（archive_confirmed 事件）＝永久退出自动可用性检查。
  fx.identityRepo.addEvent('archive_confirmed', `account:${acc.accountId}`, 'artist:1');
  const traces = await health.runDueProbes();
  assert.deepEqual(traces, []);
  assert.equal(fx.platform.requests.length, 0, '已确认归档账号不再发出例行探活');
});

test('146/F-07 请求在途期间确认归档：结果作废，不推进计划、不建故障', async (t) => {
  const fx = await m3Fixture(t);
  const acc = await seedAccount(fx);
  const now = { v: fx.START_MS };
  const gate = { sent: false, release: null };
  gate.promise = new Promise((resolve) => { gate.release = resolve; });
  const fetchGet = async (url) => {
    gate.sent = true;
    await gate.promise;
    return {
      ok: true,
      status: 404,
      finalUrl: url,
      redirectedOffDomain: false,
      errorKind: null,
      headers: {
        accountUid: '', pageKind: '', isHomepage: true, requiresLogin: false,
        cfMitigated: '', retryAfter: '', contentType: 'text/html',
      },
      body: '',
    };
  };
  const health = healthOver(fx, now, { fetchGet });
  await disable(fx, acc.accountId);
  const dueAt = health.repo.getRecord(acc.accountId).plan.nextDueAt;
  now.v = fx.START_MS + 30 * DAY_MS;

  const running = health.runDueProbes();
  for (let i = 0; i < 400 && !gate.sent; i += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(gate.sent, true, '例行探活已发出请求');
  // 请求在途期间经身份域确认归档：该结果必须作废（与归档复查同一作废语义）。
  fx.identityRepo.addEvent('archive_confirmed', `account:${acc.accountId}`, 'artist:1');
  gate.release();
  const traces = await running;
  assert.equal(traces[0].voided, true);

  const rec = health.repo.getRecord(acc.accountId);
  assert.equal(rec.plan.stage, 0, '作废结果不推进档位');
  assert.equal(rec.plan.nextDueAt, dueAt, '作废结果不重排轮询');
  assert.equal(health.repo.countOpenFaults(acc.accountId, 'homepage_404'), 0, '不建 404 主待办');
  const st = health.repo.getFaultState();
  assert.equal(st.events.length, 1, '只留一条作废审计');
  assert.equal(st.events[0].eventType, 'voided_audit');
});
