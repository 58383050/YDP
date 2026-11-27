// B02 M1 集成：账号管理面（seq 1096/1097；§3.1 端点；§11 行 4 Y 无登录）。
// 全部走真实 /api（createHandler）+ 临时真库；停用「不触远端」以假站点请求日志断言（1097 (3)）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startPlatformEnv, call } from './_fixture.js';
import { usableSession, invalidateSession } from '../../../src/server/platform/sessions.js';

async function waitFor(cond, timeoutMs = 3000) {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeoutMs) throw new Error('waitFor timeout');
    await new Promise((r) => setTimeout(r, 10));
  }
}

// sessions 模块态是进程内全局（生产语义）；同文件测试间先清本平台会话，避免跨用例泄漏。
function resetPlatformSession(platform) {
  invalidateSession(platform);
}

async function loginAndWait(env, platform) {
  resetPlatformSession(platform);
  const flow = await call(env.origin, 'POST', '/api/platform/login', { platform });
  await waitFor(() => env.login.getFlow(flow.json.flowId)?.status === 'success');
  return flow.json.flowId;
}

test('1096 (2)／504 GET /api/platform/accounts 身份恰三字段白名单＋登录状态；空库先为空表', async (t) => {
  const env = await startPlatformEnv(t);
  let res = await call(env.origin, 'GET', '/api/platform/accounts');
  assert.equal(res.status, 200);
  assert.deepEqual(res.json, []);
  // 登录建档后身份恰三字段，另有会话事实得出的登录状态
  await loginAndWait(env, 'P');
  res = await call(env.origin, 'GET', '/api/platform/accounts');
  assert.equal(res.status, 200);
  assert.equal(res.json.length, 1);
  assert.deepEqual(Object.keys(res.json[0]).sort(), ['accountUid', 'loginState', 'platform', 'platformUsername']);
  assert.equal(res.json[0].loginState, 'valid');
});

test('1097 (1) 停用缺 confirm:true 即 400、无凭据删除动作', async (t) => {
  const env = await startPlatformEnv(t);
  await loginAndWait(env, 'D');
  const before = env.db.prepare('SELECT cipher FROM platform_credential').get();
  assert.ok(before, '停用前凭据在');
  const res = await call(env.origin, 'POST', '/api/platform/accounts/D/d1/disable', {});
  assert.equal(res.status, 400);
  assert.equal(env.db.prepare('SELECT cipher FROM platform_credential').get().cipher, before.cipher);
  assert.equal(usableSession('D')?.accountUid, 'd1', '未确认时会话不受影响');
});

test('1097 (2)(3)(4) 确认停用：凭据移除、会话失效、不触远端（请求日志 0 新增）、记录不动', async (t) => {
  const env = await startPlatformEnv(t);
  await loginAndWait(env, 'P');
  const logBefore = env.fakeP.requests.length;
  // 作品/画师类记录表在本批建立，停用动作不得触碰（1097 (4)）：行数快照比对。
  const workCount = () => env.db.prepare('SELECT COUNT(*) AS n FROM work').get().n;
  assert.equal(workCount(), 0);

  const res = await call(env.origin, 'POST', '/api/platform/accounts/P/777/disable', { confirm: true });
  assert.equal(res.status, 200);
  assert.deepEqual(res.json, { disabled: true, platform: 'P', accountUid: '777' });
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n, 0, '凭据移除');
  assert.equal(usableSession('P'), null, '本地会话失效');
  assert.equal(env.fakeP.requests.length, logBefore, '停用不产生任何远端请求');
  assert.equal(workCount(), 0, '作品记录不受停用影响');
  // 停用后列表不再出现
  const list = await call(env.origin, 'GET', '/api/platform/accounts');
  assert.deepEqual(list.json, []);
});

test('1044 (1) Y 无登录入口：POST /api/platform/login {platform:"Y"} 拒绝', async (t) => {
  const env = await startPlatformEnv(t);
  const res = await call(env.origin, 'POST', '/api/platform/login', { platform: 'Y' });
  assert.equal(res.status, 400);
  assert.equal(res.json.error, 'no_login_for_platform');
});

test('1097 停用未存在账号 → 404（稳定标识沿链定位）', async (t) => {
  const env = await startPlatformEnv(t);
  const res = await call(env.origin, 'POST', '/api/platform/accounts/P/777/disable', { confirm: true });
  assert.equal(res.status, 404);
});

test('D3（二审 r4）停用按稳定标识定位：同平台两账号停用其一，另一不受影响（正反两测）', async (t) => {
  const env = await startPlatformEnv(t);
  await loginAndWait(env, 'P'); // 账号 777（登录链建档）
  // 第二条同平台账号 778（直接建档：判定面是端点按稳定标识定位，非登录流程）
  env.db
    .prepare(
      "INSERT INTO platform_account (platform, account_uid, platform_username, status, created_at) VALUES ('P', '778', '778', 'active', ?)",
    )
    .run(Date.now());
  const idOf = (uid) => env.db.prepare("SELECT id FROM platform_account WHERE platform = 'P' AND account_uid = ?").get(uid).id;
  env.db.prepare('INSERT INTO platform_credential (account_id, cipher, iv, updated_at) VALUES (?, ?, ?, ?)').run(idOf('778'), 'c2', 'i2', Date.now());
  const statusOf = (uid) => env.db.prepare("SELECT status FROM platform_account WHERE platform = 'P' AND account_uid = ?").get(uid).status;
  // 正向：停用 777
  let res = await call(env.origin, 'POST', '/api/platform/accounts/P/777/disable', { confirm: true });
  assert.equal(res.status, 200);
  assert.equal(statusOf('777'), 'disabled');
  assert.equal(statusOf('778'), 'active', '同平台另一账号不受牵连');
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n, 1, '只移除被停用账号凭据');
  assert.equal(usableSession('P'), null, '会话属被停用账号 → 失效');
  // 反向：停用 778（会话已空，无凭据可失效，动作幂等无害）
  res = await call(env.origin, 'POST', '/api/platform/accounts/P/778/disable', { confirm: true });
  assert.equal(res.status, 200);
  assert.equal(statusOf('778'), 'disabled');
  assert.equal(statusOf('777'), 'disabled');
  const list = await call(env.origin, 'GET', '/api/platform/accounts');
  assert.deepEqual(list.json, []);
});
