// B02 M1 集成：登录链与会话事实（seq 1098/1099/1044/812/813；§11 行 1—3）。
// 全部经真实 http-get + 本地假站点（真实 socket）：受控浏览器为注入替身（记录启动行为），
// 「CDP 提取→UID 校验→加密保存→激活」与生产同一条链；失效/恢复以 publish 事实与会话状态断言。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startPlatformEnv, call } from './_fixture.js';
import { usableSession, invalidateSession, setRecoveryConsumer } from '../../../src/server/platform/sessions.js';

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

test('§11 行 1：P 登录——受控窗口启动、自动提取、UID 校验通过、加密保存、会话激活', async (t) => {
  const env = await startPlatformEnv(t);
  const res = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(res.status, 200);
  assert.equal(res.json.status, 'awaiting');
  // 流程轮询：提取 Cookie → 校验（x-account-uid 与窗口落点 uid 一致）→ 激活
  await waitFor(() => usableSession('P') !== null);
  const s = usableSession('P');
  assert.equal(s.accountUid, '777');
  assert.equal(s.platform, 'P');
  assert.ok(s.cookies.includes('PHPSESSID='), '会话 Cookie 来自受控窗口提取（无手贴步骤）');
  // 启动行为：登录页被打开（1098 (1)）
  assert.ok(env.fakeP.requests.some((r) => r.path === '/login.php'));
  // 校验请求经 http-get 发出且带 Cookie
  assert.ok(env.fakeP.requests.some((r) => r.path.startsWith('/ajax/user/777/profile')));
  // 加密保存（1098 (3)）：密文落盘，明文 Cookie 0 命中
  const cred = env.db.prepare('SELECT cipher, iv FROM platform_credential').get();
  assert.ok(cred);
  assert.ok(!Buffer.from(cred.cipher, 'base64').toString('latin1').includes('sid-ok-1'), '密文不含明文 Cookie');
});

test('§11 行 1：UID 不匹配（200 但身份异）→ 不激活；无 Cookie → requires-login 不激活', async (t) => {
  resetPlatformSession('P');
  const env = await startPlatformEnv(t);
  env.fakeP.state.mode = 'mismatch';
  await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  // 等到校验请求确实发生并被拒（mismatch 模式下流程留在 awaiting，继续轮询）
  await waitFor(() => env.fakeP.requests.some((r) => r.path.startsWith('/ajax/user/777/profile')));
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(usableSession('P'), null, '身份异不激活（UID 校验拒绝）');
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM platform_account').get().n, 0, '未建档');

  env.fakeP.state.mode = 'nologin';
  await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(usableSession('P'), null, 'requires-login 不激活');
});

test('§11 行 3：D 登录——凭据在窗口内提交、会话保存并复用（verifyStored）', async (t) => {
  const env = await startPlatformEnv(t);
  await call(env.origin, 'POST', '/api/platform/login', { platform: 'D' });
  await waitFor(() => usableSession('D') !== null);
  assert.equal(usableSession('D').accountUid, 'd1');
  assert.ok(env.fakeD.requests.some((r) => r.path === '/session'), '凭据提交在假站点窗口路径内完成');
  // 复用路径：会话失效后 verifyStored 以存储凭据再激活
  invalidateSession('D');
  const verdict = await env.login.verifyStored('D');
  assert.deepEqual(verdict, { ok: true });
  assert.equal(usableSession('D').accountUid, 'd1');
});

test('§11 行 2：P 会话过期 → 812 失效事实（publish）＋本地会话失效；恢复登录 → 813 恢复事件＋恢复事实', async (t) => {
  resetPlatformSession('P');
  const env = await startPlatformEnv(t);
  const recovered = [];
  setRecoveryConsumer((e) => recovered.push(e));
  const flow = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  await waitFor(() => env.login.getFlow(flow.json.flowId)?.status === 'success');
  // （复登语义随跨用例全局态而异——失效/恢复的首次激活语义由 sessions 单元测试以全新平台键覆盖。）

  // 会话过期（假站点转 requires-login）→ 在线核验判失效
  env.fakeP.state.mode = 'nologin';
  const verdict = await env.login.verifyStored('P');
  assert.equal(verdict.ok, false);
  const types = env.facts.map((f) => f.detail.type);
  assert.deepEqual(types.slice(-1), ['login_invalidated'], '812 失效事实产生');
  assert.equal(env.facts.at(-1).detail.platform, 'P');
  assert.equal(usableSession('P'), null);

  // 重新授权走通（假站点恢复 ok）→ verifyStored 再激活
  env.fakeP.state.mode = 'ok';
  const ok = await env.login.verifyStored('P');
  assert.deepEqual(ok, { ok: true });
  assert.deepEqual(
    env.facts.map((f) => f.detail.type).slice(-2),
    ['login_invalidated', 'login_restored'],
    '恢复事实发布（失效→恢复序列）',
  );
  // （首个恢复事件属跨用例全局态复登——失效→恢复的单次触发语义由 sessions 单元测试覆盖；
  //  此处断言核验恢复动作确又一次触发消费位。）
  assert.deepEqual(recovered.at(-1), { type: 'session_recovered', platform: 'P' }, '813 恢复事件触发消费位');
});

test('§3.1 同平台在途流程去重：awaiting 中重复发起返回同一 flowId', async (t) => {
  const env = await startPlatformEnv(t);
  env.fakeP.state.mode = 'nologin'; // 保持 awaiting（校验不过不失败、继续等待）
  const a = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  const b = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(a.json.flowId, b.json.flowId);
  const st = await call(env.origin, 'GET', `/api/platform/login/${a.json.flowId}`);
  assert.equal(st.json.status, 'awaiting');
});

test('credentialKey 缺失：登录流程以明确失败收口（不静默、不写明文）', async (t) => {
  const env = await startPlatformEnv(t, { credentialKey: '' });
  const res = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(res.json.status, 'failed');
  assert.equal(res.json.reason, 'credential_key_missing');
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n, 0);
});

test('1099 (2) 独立登录浏览器导航/管理入口不存在（路由枚举）', async (t) => {
  const env = await startPlatformEnv(t);
  for (const p of ['/api/platform/login-browser', '/api/platform/browser', '/api/platform/browser/manage']) {
    const res = await call(env.origin, 'GET', p);
    assert.equal(res.status, 404, `${p} 必须不存在`);
  }
});
