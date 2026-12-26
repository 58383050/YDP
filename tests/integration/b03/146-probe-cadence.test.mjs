// 146（G-CAND-153）停用探活节奏 1→2→4→4…、重启补检、已归档排除与在途归档作废（黑盒进程契约）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startProbeEnv, seedAccount, actAccount, getRecord, patchPlan, getFaultState,
  countOpenFaults, createGate, waitUntil, assertNear, DAY_MS,
} from './_probe-fixture.mjs';

test('146 到点只探一次，档位 0→1 且未到期重启不重发', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });

  const t1 = Date.now();
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: t1 - 30 * DAY_MS, anchorAt: t1 - 30 * DAY_MS, nextDueAt: t1 - 1000 });
  await srv.restart();
  const db = srv.openDb();
  await waitUntil(() => getRecord(db, acc.accountId).plan.stage === 1, { message: '未推进至 stage 1' });
  assert.equal(upstream.requests.length, 1, '到点只发一次请求');
  assertNear(getRecord(db, acc.accountId).plan.nextDueAt, Date.now() + 60 * DAY_MS, 10_000, '第二档 2 个月');

  // 未到期重启不再发请求（到点只探一次）
  await srv.restart();
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(upstream.requests.length, 1, '未到点重复启动不再发请求');
});

test('146 后续档位按 2→4→4 月推进，第四档起不再翻倍', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv);
  await actAccount(srv, acc.accountId, 'disable');
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>' });

  // 直接将前置阶段设为 stage=1 到期，验证 1→2（120 天）与 2→3（仍 120 天）
  const t1 = Date.now();
  patchPlan(srv.openDb(), acc.accountId, {
    stage: 1,
    disabledAt: t1 - 90 * DAY_MS,
    anchorAt: t1 - 60 * DAY_MS,
    nextDueAt: t1 - 1000,
  });
  await srv.restart();
  let db = srv.openDb();
  await waitUntil(() => getRecord(db, acc.accountId).plan.stage === 2, { message: '未推进至 stage 2' });
  assert.equal(upstream.requests.length, 1);
  assertNear(getRecord(db, acc.accountId).plan.nextDueAt, Date.now() + 120 * DAY_MS, 10_000, '第三档 4 个月');

  patchPlan(db, acc.accountId, { nextDueAt: Date.now() - 1000 });
  await srv.restart();
  db = srv.openDb();
  await waitUntil(() => getRecord(db, acc.accountId).plan.stage === 3, { message: '未推进至 stage 3' });
  assert.equal(upstream.requests.length, 2);
  assertNear(getRecord(db, acc.accountId).plan.nextDueAt, Date.now() + 120 * DAY_MS, 10_000, '第四档仍为 4 个月');
});

test('145/560 已确认归档账号不进入例行探活范围；正常停用账号仍被探测', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const archived = await seedAccount(srv, { platform: 'p', accountUid: 'uid-archived' });
  const active = await seedAccount(srv, { platform: 'p', accountUid: 'uid-active' });
  await actAccount(srv, archived.accountId, 'disable');
  await actAccount(srv, active.accountId, 'disable');
  upstream.set(archived.homepagePath, { status: 404 });
  upstream.set(active.homepagePath, { status: 404 });

  const db0 = srv.openDb();
  const past = Date.now() - 1000;
  patchPlan(db0, archived.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  patchPlan(db0, active.accountId, { disabledAt: past - 30 * DAY_MS, anchorAt: past - 30 * DAY_MS, nextDueAt: past });
  db0.prepare("INSERT INTO identity_event (kind, subject, detail) VALUES ('archive_confirmed', ?, 'artist:1')").run(`account:${archived.accountId}`);

  await srv.restart();
  const db1 = srv.openDb();
  await waitUntil(() => getRecord(db1, active.accountId).plan.stage === 1, { message: '未归档停用账号应正常被探活' });
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.deepEqual(upstream.requests.map((r) => r.path), [active.homepagePath], '已确认归档账号不再发出例行探活');
});

test('146/F-07 请求在途期间确认归档：结果作废，不推进计划、不建故障', async (t) => {
  const { srv, upstream } = await startProbeEnv(t);
  const acc = await seedAccount(srv, { platform: 'p', accountUid: 'uid-inflight-arch' });
  await actAccount(srv, acc.accountId, 'disable');
  const dueAt = Date.now() - 1000;
  patchPlan(srv.openDb(), acc.accountId, { disabledAt: dueAt - 30 * DAY_MS, anchorAt: dueAt - 30 * DAY_MS, nextDueAt: dueAt });

  const gate = createGate();
  upstream.set(acc.homepagePath, { status: 404, body: '<p>Page not found</p>', gate: gate.promise });

  await srv.restart();
  await upstream.waitRequest((r) => r.path === acc.homepagePath, 5000);
  const db = srv.openDb();
  db.prepare("INSERT INTO identity_event (kind, subject, detail) VALUES ('archive_confirmed', ?, 'artist:1')").run(`account:${acc.accountId}`);
  gate.release();

  await waitUntil(() => getFaultState(db).events.length >= 1, { message: '等待在途归档作废审计落库' });
  const rec = getRecord(db, acc.accountId);
  assert.equal(rec.plan.stage, 0, '作废结果不推进档位');
  assert.equal(rec.plan.nextDueAt, dueAt, '作废结果不重排轮询');
  assert.equal(countOpenFaults(db, acc.accountId, 'homepage_404'), 0, '不建 404 主待办');
  const st = getFaultState(db);
  assert.equal(st.events.length, 1, '只留一条作废审计');
  assert.equal(st.events[0].eventType, 'voided_audit');
});
