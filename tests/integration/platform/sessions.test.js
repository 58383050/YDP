import test from 'node:test';
import assert from 'node:assert/strict';
import { startPlatformEnv, call } from './_fixture.js';
import { usableSession, invalidateSession, setRecoveryConsumer } from '../../../src/server/platform/sessions.js';

// sessions 模块态是进程内全局（生产语义）；同文件测试间先清本平台会话，避免跨用例泄漏。
function resetPlatformSession(platform) {
  invalidateSession(platform);
}

test('1098 opens Pixiv sign-in, verifies imported UID and encrypts credentials', async (t) => {
  const opened = [];
  const env = await startPlatformEnv(t, { openBrowser: (url) => { opened.push(url); } });
  const res = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(res.status, 200);
  assert.equal(res.json.status, 'awaiting');
  assert.deepEqual(opened, [env.fakeP.origin + '/login.php']);
  const imported = await call(env.origin, 'POST', '/api/platform/login', {
    platform: 'P', flowId: res.json.flowId, cookie: 'PHPSESSID=777_sid-ok-1',
  });
  assert.equal(imported.json.status, 'success');
  const session = usableSession('P');
  assert.equal(session.accountUid, '777');
  assert.equal(session.cookies, 'PHPSESSID=777_sid-ok-1');
  assert.ok(env.fakeP.requests.some((r) => r.path === '/'));
  // 加密保存（1098 (3)）：密文落盘，明文 Cookie 0 命中
  const cred = env.db.prepare('SELECT cipher, iv FROM platform_credential').get();
  assert.ok(cred);
  assert.ok(!Buffer.from(cred.cipher, 'base64').toString('latin1').includes('777_sid-ok-1'), '密文不含明文 Cookie');
});

test('1098 mismatched and anonymous sessions stay inactive', async (t) => {
  resetPlatformSession('P');
  const env = await startPlatformEnv(t);
  env.fakeP.state.mode = 'mismatch';
  assert.equal((await env.login.importCookie('P', 'PHPSESSID=777_sid-ok-1')).reason, 'identity_mismatch');
  assert.equal(usableSession('P'), null);
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM platform_account').get().n, 0);
  env.fakeP.state.mode = 'nologin';
  assert.equal((await env.login.importCookie('P', 'PHPSESSID=777_sid-ok-1')).reason, 'requires_login');
  assert.equal(usableSession('P'), null);
});

test('1098 imports and reuses a Danbooru session', async (t) => {
  const env = await startPlatformEnv(t);
  assert.equal((await env.login.importCookie('D', 'DSESS=d-ok-1')).status, 'success');
  assert.equal(usableSession('D').accountUid, 'd1');
  // 复用路径：会话失效后 verifyStored 以存储凭据再激活
  invalidateSession('D');
  const verdict = await env.login.verifyStored('D');
  assert.deepEqual(verdict, { ok: true });
  assert.equal(usableSession('D').accountUid, 'd1');
});

test('812 and 813 publish session lapse and recovery', async (t) => {
  resetPlatformSession('P');
  const env = await startPlatformEnv(t);
  const recovered = [];
  setRecoveryConsumer((e) => recovered.push(e));
  assert.equal((await env.login.importCookie('P', 'PHPSESSID=777_sid-ok-1')).status, 'success');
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

test('1098 simultaneous browser launch requests share a flow', async (t) => {
  const env = await startPlatformEnv(t);
  env.fakeP.state.mode = 'nologin'; // 保持 awaiting（校验不过不失败、继续等待）
  const a = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  const b = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(a.json.flowId, b.json.flowId);
  assert.equal(b.json.status, 'awaiting');
  assert.equal((await call(env.origin, 'DELETE', '/api/platform/login/' + a.json.flowId)).json.reason, 'cancelled');
});

test('Missing credential key is reported', async (t) => {
  const env = await startPlatformEnv(t, { credentialKey: '' });
  const res = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P' });
  assert.equal(res.json.status, 'failed');
  assert.equal(res.json.reason, 'credential_key_missing');
  assert.equal(env.db.prepare('SELECT COUNT(*) AS n FROM platform_credential').get().n, 0);
});

test('1099 has no independent browser management routes', async (t) => {
  const env = await startPlatformEnv(t);
  for (const p of ['/api/platform/login-browser', '/api/platform/browser', '/api/platform/browser/manage']) {
    const res = await call(env.origin, 'GET', p);
    assert.equal(res.status, 404, `${p} 必须不存在`);
  }
});
