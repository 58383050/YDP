// M3 人工处置 HTTP 端点黑盒集成测试：真实服务进程 + 临时真库 + 本地回环假平台。
// 裁定三：界面写/读操作不触发网络请求，只读本地记录。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, startMockHttp } from '../../helpers/server-contract.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;

let mock = null;
let srv = null;
let mockRequests = [];

before(async () => {
  mock = await startMockHttp(null, (req, res) => {
    mockRequests.push(req.url);
    res.writeHead(200, { 'x-page-kind': 'profile' });
    res.end('ok');
  });
  srv = await startServer(null, { env: { R275_PLATFORM_BASE_URL: mock.baseUrl } });
});

after(async () => {
  await srv?.cleanup();
  await mock?.close();
});

async function seedAccount(platform = 'p', accountUid = `uid-${Math.random().toString(36).slice(2, 8)}`) {
  const db = srv.openDb();
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const res = await srv.request('POST', '/api/accounts', {
    artistId, platform, accountUid, displayName: `${platform}:${accountUid}`,
  });
  assert.equal(res.status, 200);
  return { db, artistId, accountId: res.body.account.id, platform, accountUid };
}

function getRecord(db, accountId) {
  const row = db.prepare(
    "SELECT state, version, plan FROM account_check WHERE account_id = ? AND kind = 'homepage_probe'",
  ).get(accountId);
  if (!row) return { accountId, state: 'active', version: 0, plan: { stage: 0, anchorAt: 0, nextDueAt: 0, normalSince: 0 } };
  return { accountId, state: row.state, version: row.version, plan: JSON.parse(row.plan) };
}

function getFaultState(db) {
  const faults = db.prepare('SELECT id, account_id, kind, state FROM account_fault ORDER BY id').all().map((r) => ({
    id: r.id, issue: `acct:${r.account_id}:${r.kind}`, accountId: r.account_id, kind: r.kind, state: r.state,
  }));
  const events = db.prepare('SELECT id, account_fault_id, event_type, at, voided, detail FROM fault_event ORDER BY id').all().map((r) => ({
    id: r.id, faultId: r.account_fault_id, eventType: r.event_type, at: r.at, voided: r.voided, detail: r.detail,
  }));
  return { faults, events };
}

function openIssuesFor(db, accountId) {
  return getFaultState(db).faults.filter((f) => f.accountId === accountId && f.state === 'open').map((f) => f.issue);
}

function listActions(db, accountId) {
  return db.prepare('SELECT action, at FROM account_action WHERE account_id = ? ORDER BY id').all(accountId);
}

function seedOpenFault(db, accountId, kind = 'homepage_404', at = Date.now()) {
  const existing = db.prepare('SELECT id, state FROM account_fault WHERE account_id = ? AND kind = ?').get(accountId, kind);
  let faultId;
  if (existing) {
    db.prepare("UPDATE account_fault SET state = 'open' WHERE id = ?").run(existing.id);
    faultId = existing.id;
  } else {
    faultId = Number(db.prepare("INSERT INTO account_fault (account_id, kind, state) VALUES (?, ?, 'open')").run(accountId, kind).lastInsertRowid);
  }
  db.prepare(
    "INSERT INTO fault_event (account_fault_id, event_type, at, voided, detail) VALUES (?, '404', ?, 0, '可信主页 404/410')",
  ).run(faultId, at);
  return `acct:${accountId}:${kind}`;
}

test('145/154/161/162/163/170 人工停用/正常端点先持久化后改状态、幂等', async () => {
  const { db, accountId } = await seedAccount();
  const t0 = Date.now();
  const r1 = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  const t1 = Date.now();
  assert.equal(r1.status, 200);
  assert.equal(r1.body.applied, true);
  assert.equal(r1.body.state, 'disabled');
  assert.equal(r1.body.version, 1);
  assert.ok(r1.body.nextDueAt >= t0 + 30 * DAY_MS - 1000 && r1.body.nextDueAt <= t1 + 30 * DAY_MS + 1000);
  const anchorBefore = getRecord(db, accountId).plan.anchorAt;

  const r2 = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  assert.equal(r2.body.applied, false);
  assert.equal(r2.body.reason, 'already_disabled');
  assert.equal(getRecord(db, accountId).plan.anchorAt, anchorBefore);

  const r3 = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(r3.body.applied, true);
  assert.equal(r3.body.state, 'normal');
  assert.equal(r3.body.nextDueAt, 0);
});

test('160/172 界面写/读操作不触发网络请求、只读本地记录（裁定三）', async () => {
  const { db, accountId } = await seedAccount();
  const reqsBefore = mockRequests.length;
  await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  const snap = JSON.stringify(getRecord(db, accountId));
  const g = await srv.request('GET', `/api/accounts/${accountId}/faults`);
  assert.equal(g.status, 200);
  assert.equal(mockRequests.length, reqsBefore);
  assert.equal(JSON.stringify(getRecord(db, accountId)), snap);
});

test('170 已正常且无新待办不可重复提交正常、不刷新 24 小时冷却', async () => {
  const { db, accountId } = await seedAccount();
  await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  const first = getRecord(db, accountId);
  await new Promise((resolve) => setTimeout(resolve, 25));
  const r = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'already_normal');
  assert.equal(getRecord(db, accountId).plan.normalSince, first.plan.normalSince);
});

test('145 停用后人工正常不额外发恢复提示或新待办', async () => {
  const { db, accountId } = await seedAccount();
  const sse = await srv.openSse('/api/artist-panel/stream');
  await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  const faultsBefore = getFaultState(db).faults.length;
  await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  await sse.waitEvent((e) => e.event === 'panel-changed' && e.data?.accountId === accountId && e.data?.change === 'normal', 5000);
  sse.close();
  assert.equal(getFaultState(db).faults.length, faultsBefore);
  assert.equal(listActions(db, accountId).length, 2);
  assert.ok(sse.events.filter((e) => e.data?.accountId === accountId).every((e) => e.event === 'panel-changed'));
});

test('162 无效 action 与无效 id 返回 400，不改本地记录', async () => {
  const { db, accountId } = await seedAccount();
  const snap = JSON.stringify(getRecord(db, accountId));
  const bad = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'bogus' });
  assert.equal(bad.status, 400);
  const badId = await srv.request('POST', '/api/accounts/0/action', { action: 'disable' });
  assert.equal(badId.status, 400);
  assert.equal(JSON.stringify(getRecord(db, accountId)), snap);
});

test('172 GET faults 只读返回该账号故障（两处入口读同一份状态）', async () => {
  const { db, accountId } = await seedAccount();
  const issue = seedOpenFault(db, accountId);
  const g = await srv.request('GET', `/api/accounts/${accountId}/faults`);
  assert.equal(g.status, 200);
  assert.equal(g.body.faults.length, 1);
  assert.equal(g.body.faults[0].accountId, accountId);
  assert.equal(g.body.faults[0].issue, issue);

  const byIssue = await srv.request('GET', `/api/accounts/faults/${encodeURIComponent(issue)}`);
  assert.equal(byIssue.status, 200);
  assert.equal(byIssue.body.issue, issue);
  assert.equal(byIssue.body.state, 'open');
});

test('163 人工正常提交成功清除当次 open 故障、按既有规则落账（r2 / 172 同故障 ID）', async () => {
  const { db, accountId } = await seedAccount();
  const issue = seedOpenFault(db, accountId);
  assert.deepEqual(openIssuesFor(db, accountId), [issue]);

  const r = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(r.status, 200);
  assert.equal(r.body.applied, true);
  assert.equal(r.body.state, 'normal');

  const after = getFaultState(db);
  assert.deepEqual(openIssuesFor(db, accountId), []);
  assert.equal(after.faults.find((f) => f.issue === issue).state, 'resolved');
  const faultId = after.faults.find((f) => f.issue === issue).id;
  assert.equal(after.events.filter((e) => e.faultId === faultId && e.eventType === '404').length, 1);
  assert.equal(after.events.filter((e) => e.faultId === faultId && e.eventType === 'resolved').length, 1);
  assert.equal(getRecord(db, accountId).plan.nextDueAt, 0);
  assert.equal(listActions(db, accountId).length, 1);
});

test('163 人工正常清除后新可信 404 仍重新进入处理区、不写永久白名单', async () => {
  const { db, accountId } = await seedAccount();
  const issue = seedOpenFault(db, accountId);
  await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.deepEqual(openIssuesFor(db, accountId), []);

  seedOpenFault(db, accountId, 'homepage_404', Date.now() + 1000);
  const st = getFaultState(db);
  const faultId = st.faults.find((f) => f.issue === issue).id;
  assert.deepEqual(openIssuesFor(db, accountId), [issue]);
  assert.equal(st.events.filter((e) => e.faultId === faultId && e.eventType === '404').length, 2);
  assert.equal(st.events.filter((e) => e.faultId === faultId && e.eventType === 'resolved').length, 1);
});

test('170 已正常且无新待办不得重复提交正常、24h 冷却不刷新', async () => {
  const { db, accountId } = await seedAccount();
  seedOpenFault(db, accountId);
  const first = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(first.body.applied, true);
  const normalSince = getRecord(db, accountId).plan.normalSince;
  assert.deepEqual(openIssuesFor(db, accountId), []);

  await new Promise((resolve) => setTimeout(resolve, 25));
  const second = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(second.body.applied, false);
  assert.equal(second.body.reason, 'already_normal');
  assert.equal(getRecord(db, accountId).plan.normalSince, normalSince);
  assert.equal(getRecord(db, accountId).version, first.body.version);
  assert.equal(listActions(db, accountId).length, 1);
});

test('170 同账号保留的独立问题不构成新待办、不得借其重复提交正常或刷新冷却', async () => {
  const { db, accountId } = await seedAccount();
  const homeIssue = seedOpenFault(db, accountId, 'homepage_404');
  const identityIssue = seedOpenFault(db, accountId, 'identity_pending');
  const first = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(first.body.applied, true);
  assert.deepEqual(openIssuesFor(db, accountId), [identityIssue]);
  const beforeRec = getRecord(db, accountId);
  const beforeActions = listActions(db, accountId).length;

  await new Promise((resolve) => setTimeout(resolve, 25));
  const second = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(second.body.applied, false);
  assert.equal(second.body.reason, 'already_normal');
  assert.equal(getRecord(db, accountId).plan.normalSince, beforeRec.plan.normalSince);
  assert.equal(getRecord(db, accountId).version, beforeRec.version);
  assert.equal(listActions(db, accountId).length, beforeActions);
  assert.deepEqual(openIssuesFor(db, accountId), [identityIssue]);

  seedOpenFault(db, accountId, 'homepage_404', Date.now() + 1000);
  assert.deepEqual(openIssuesFor(db, accountId).sort(), [homeIssue, identityIssue].sort());
  const third = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(third.body.applied, true);
  assert.ok(getRecord(db, accountId).plan.normalSince >= beforeRec.plan.normalSince);
});

test('163/172 同账号两个 open 故障时人工正常仅解决当次主页故障、另一故障保持 open', async () => {
  const { db, accountId } = await seedAccount();
  const homeIssue = seedOpenFault(db, accountId, 'homepage_404');
  const identityIssue = seedOpenFault(db, accountId, 'identity_pending');
  assert.deepEqual(openIssuesFor(db, accountId).sort(), [homeIssue, identityIssue].sort());

  const r = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  assert.equal(r.body.applied, true);
  const after = getFaultState(db);
  assert.equal(after.faults.find((f) => f.issue === homeIssue).state, 'resolved');
  assert.equal(after.faults.find((f) => f.issue === identityIssue).state, 'open');
  assert.deepEqual(openIssuesFor(db, accountId), [identityIssue]);
});

test('162 故障清除失败时 state/version/故障/动作日志四者全回旧值（SQLite 触发器注入真实事务失败）', async () => {
  const { db, accountId } = await seedAccount();
  seedOpenFault(db, accountId);
  const before = {
    record: JSON.stringify(getRecord(db, accountId)),
    faults: JSON.stringify(getFaultState(db)),
    actions: listActions(db, accountId).length,
    events: db.prepare('SELECT COUNT(*) AS n FROM fault_event').get().n,
  };

  db.exec("CREATE TRIGGER fail_fault_event BEFORE INSERT ON fault_event BEGIN SELECT RAISE(ABORT, 'injected_fault_clear_failed'); END;");
  let r;
  try {
    r = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'normal' });
  } finally {
    db.exec('DROP TRIGGER IF EXISTS fail_fault_event;');
  }

  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'save_failed');
  assert.equal(r.body.state, 'active');
  assert.equal(r.body.version, 0);
  assert.equal(JSON.stringify(getRecord(db, accountId)), before.record);
  assert.equal(JSON.stringify(getFaultState(db)), before.faults);
  assert.equal(listActions(db, accountId).length, before.actions);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM fault_event').get().n, before.events);
});

test('162 保存失败真实原因经既有返回路径可读（detail = SQLite 持久化边界抛出的失败）', async () => {
  const { db, accountId } = await seedAccount();
  db.exec("CREATE TRIGGER fail_account_check BEFORE INSERT ON account_check BEGIN SELECT RAISE(ABORT, 'review_disk_failure'); END;");
  let r;
  try {
    r = await srv.request('POST', `/api/accounts/${accountId}/action`, { action: 'disable' });
  } finally {
    db.exec('DROP TRIGGER IF EXISTS fail_account_check;');
  }
  assert.equal(r.status, 200);
  assert.equal(r.body.applied, false);
  assert.equal(r.body.reason, 'save_failed');
  assert.match(r.body.detail, /review_disk_failure/);
  assert.equal(getRecord(db, accountId).state, 'active');
});
