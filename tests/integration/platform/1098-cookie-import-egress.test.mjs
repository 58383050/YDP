import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listenFree } from '../_listen.js';
import { call, fakeProxyLine, startPlatformEnv } from './_fixture.js';
import { httpGet } from '../../../src/server/platform/http-get.js';
import { resolveSessionEgress } from '../../../src/server/platform/accounts/session-egress.js';
import { accountSourceAtPort } from '../../../src/server/platform/egress-ports.js';
import { invalidateSession } from '../../../src/server/platform/sessions.js';

const PIXIV = 'cf_clearance=p-test==; PHPSESSID=777_sid-ok-1; preference=a=b';
const DANBOORU = '_danbooru2_session=d-ok-1; preference=d-test==';
const danbooru = { cookieName: '_danbooru2_session' };
const submit = (env, platform, cookie, proxyPort) =>
  call(env.origin, 'POST', '/api/platform/login', { platform, cookie, proxyPort });

function proxyEnv(t, proxy, bypass = '') {
  const values = { http_proxy: proxy, https_proxy: proxy, no_proxy: bypass };
  const previous = Object.fromEntries(Object.keys(values).map((name) => [name, process.env[name]]));
  Object.assign(process.env, values);
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
}

test('1098 default import sends the full Pixiv and Danbooru Cookie through the environment proxy with a 15 s budget', async (t) => {
  const proxy = await fakeProxyLine(t);
  proxyEnv(t, proxy.url);
  const budgets = [];
  const env = await startPlatformEnv(t, {
    danbooru,
    request(url, options) {
      budgets.push(options.timeoutMs);
      return httpGet(url, options);
    },
  });

  assert.equal((await submit(env, 'P', ` Cookie: ${PIXIV} `)).json.status, 'success');
  assert.equal((await submit(env, 'D', DANBOORU)).json.status, 'success');
  assert.deepEqual(proxy.state.forward.map(({ path }) => path),
    [`${env.fakeP.origin}/`, `${env.fakeD.origin}/profile.json`]);
  assert.deepEqual(budgets, [15000, 15000]);
  assert.deepEqual(env.fakeP.requests.map(({ path, cookie }) => [path, cookie]), [['/', PIXIV]]);
  assert.deepEqual(env.fakeD.profileCookies, [DANBOORU]);
});

test('1098 default import honors NO_PROXY while an explicit Danbooru port takes precedence', async (t) => {
  const proxy = await fakeProxyLine(t);
  proxyEnv(t, proxy.url, '127.0.0.1');
  const routes = [];
  const env = await startPlatformEnv(t, {
    danbooru,
    request(url, options) {
      routes.push(options.egress);
      if (options.egress?.kind === 'port') {
        return httpGet(url, { ...options, egress: { kind: 'proxy', url: proxy.url } });
      }
      return httpGet(url, options);
    },
  });

  assert.equal((await submit(env, 'D', DANBOORU)).json.status, 'success');
  assert.equal(proxy.state.forward.length, 0);
  assert.equal((await submit(env, 'D', DANBOORU, 7907)).json.status, 'success');
  assert.deepEqual(routes, [undefined, { kind: 'port', port: 7907 }]);
  assert.equal(proxy.state.forward.length, 1);
});

test('1098 a refused environment proxy names the endpoint, redacts its credentials and leaves the account unsaved', async (t) => {
  const listener = http.createServer();
  const port = await listenFree(listener);
  await new Promise((resolve) => listener.close(resolve));
  proxyEnv(t, `http://proxy-user:proxy-secret@127.0.0.1:${port}`);
  const env = await startPlatformEnv(t, { danbooru });
  // 直连后备同样不可达：验证代理拒绝时的诊断不被后备直连结果覆盖。
  const targetListener = http.createServer();
  const targetPort = await listenFree(targetListener);
  await new Promise((resolve) => targetListener.close(resolve));
  env.db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source IN ('P', 'D')")
    .run(`http://127.0.0.1:${targetPort}`);
  const { json } = await submit(env, 'D', DANBOORU);
  assert.equal(json.status, 'failed');
  assert.equal(json.reason, 'connection');
  assert.match(json.detail, new RegExp(`127\\.0\\.0\\.1:${port}.*ECONNREFUSED`));
  assert.doesNotMatch(JSON.stringify(json), /proxy-user|proxy-secret|d-ok-1/);
  assert.deepEqual(env.fakeD.profileCookies, []);
  assert.deepEqual((await call(env.origin, 'GET', '/api/platform/accounts')).json, []);
});

test('1098 default import prefers HTTPS_PROXY and reads the Windows manual HTTPS proxy when the environment is empty', async () => {
  const target = 'https://test.invalid';
  const options = {
    os: 'win32',
    env: {},
    readSettings: async () => [
      '    ProxyEnable    REG_DWORD    0x1',
      '    ProxyServer    REG_SZ    http=127.0.0.1:7896;https=127.0.0.1:7897',
      '    ProxyOverride    REG_SZ    *.local.invalid;<local>',
    ].join('\r\n'),
  };
  assert.deepEqual((await resolveSessionEgress(target, undefined, options)).egress,
    { kind: 'proxy', url: 'http://127.0.0.1:7897/' });
  assert.equal((await resolveSessionEgress('https://host.local.invalid', undefined, options)).egress, undefined);
  const env = { HTTP_PROXY: 'http://127.0.0.1:8888', HTTPS_PROXY: 'http://127.0.0.1:8889' };
  assert.deepEqual((await resolveSessionEgress(target, undefined, { ...options, env })).egress,
    { kind: 'proxy', url: 'http://127.0.0.1:8889/' });
});

test('1098 manual Danbooru import can use an unregistered local verification port', async (t) => {
  let proxy;
  do {
    proxy = await fakeProxyLine(t, { loopbackOnly: true });
  } while (accountSourceAtPort(proxy.port));
  proxyEnv(t, '', '*');
  const env = await startPlatformEnv(t, { danbooru });
  const endpoint = '/api/platform/login';
  const started = await call(env.origin, 'POST', endpoint, { platform: 'D', proxyPort: proxy.port });
  assert.equal(started.status, 200);
  assert.equal(started.json.proxyPort, proxy.port);
  const result = await call(env.origin, 'POST', endpoint, {
    platform: 'D', flowId: started.json.flowId, cookie: DANBOORU,
  });
  assert.equal(result.json.status, 'success');
  assert.deepEqual(env.fakeD.profileCookies, [DANBOORU]);
  assert.equal(proxy.state.forward.length, 1);
  assert.equal((await submit(env, 'D', DANBOORU, 65536)).status, 400);
});

test('1098 the automatic proxy verifies both saved accounts on refresh and after reopening the database', async (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'r275-1098-proxy-'));
  const directPaths = [];
  const direct = http.createServer((req, res) => {
    directPaths.push(req.url);
    res.writeHead(503).end();
  });
  const target = `http://127.0.0.1:${await listenFree(direct)}`;
  t.after(() => new Promise((resolve) => direct.close(resolve)));

  let first;
  let reopened;
  try {
    first = await startPlatformEnv(t, { dataDir, danbooru });
    const routes = new Map([
      [`${target}/`, `${first.fakeP.origin}/`],
      [`${target}/profile.json`, `${first.fakeD.origin}/profile.json`],
    ]);
    const proxy = http.createServer((req, res) => {
      const upstream = routes.get(req.url);
      if (!upstream) return res.writeHead(502).end();
      const forwarded = http.get(upstream, { headers: { cookie: req.headers.cookie } }, (reply) => {
        res.writeHead(reply.statusCode, reply.headers);
        reply.pipe(res);
      });
      forwarded.on('error', () => res.destroy());
    });
    proxyEnv(t, `http://127.0.0.1:${await listenFree(proxy)}`);
    t.after(() => new Promise((resolve) => proxy.close(resolve)));
    const setTarget = (env) => env.db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source IN ('P', 'D')").run(target);
    setTarget(first);

    assert.equal((await submit(first, 'P', PIXIV)).json.status, 'success');
    assert.equal((await submit(first, 'D', DANBOORU)).json.status, 'success');
    const refresh = await Promise.all([
      call(first.origin, 'POST', '/api/platform/accounts/P/777/verify'),
      call(first.origin, 'POST', '/api/platform/accounts/D/d1/verify'),
    ]);
    await first.close();
    invalidateSession('P');
    invalidateSession('D');
    reopened = await startPlatformEnv(t, { dataDir });
    setTarget(reopened);
    await reopened.login.restorePlatformSessions();
    const { json: accounts } = await call(reopened.origin, 'GET', '/api/platform/accounts');

    assert.deepEqual({
      refresh: refresh.map(({ json }) => json),
      restored: accounts.map(({ platform, accountUid, loginState }) => [platform, accountUid, loginState]).sort(),
      directPaths: directPaths.sort(),
    }, {
      refresh: [{ ok: true }, { ok: true }],
      restored: [['D', 'd1', 'valid'], ['P', '777', 'valid']],
      directPaths: [],
    });
    assert.deepEqual(first.fakeP.requests.map(({ cookie }) => cookie), [PIXIV, PIXIV, PIXIV]);
    assert.deepEqual(first.fakeD.profileCookies, [DANBOORU, DANBOORU, DANBOORU]);
  } finally {
    await reopened?.close();
    await first?.close();
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test('1098 HTTPS CONNECT distinguishes proxy authentication from an upstream failure without exposing credentials', async (t) => {
  const proxy = http.createServer();
  const targetPort = await listenFree(proxy);
  t.after(() => new Promise((resolve) => proxy.close(resolve)));
  const target = 'https://127.0.0.1:4443';
  const observed = [];
  let refusal = '407 Proxy Authentication Required';
  proxy.on('connect', (req, socket) => {
    observed.push([req.url, refusal, req.headers.cookie]);
    const challenge = refusal.startsWith('407') ? 'Proxy-Authenticate: Basic realm="fixture"\r\n' : '';
    socket.end(`HTTP/1.1 ${refusal}\r\n${challenge}Content-Length: 0\r\nConnection: close\r\n\r\n`);
  });
  proxyEnv(t, `http://proxy-user:proxy-secret@127.0.0.1:${targetPort}`);
  const env = await startPlatformEnv(t, { danbooru });
  env.db.prepare("UPDATE source_adapter SET target_domain = ? WHERE source IN ('P', 'D')").run(target);

  const p = (await submit(env, 'P', PIXIV)).json;
  refusal = '502 Bad Gateway';
  const d = (await submit(env, 'D', DANBOORU)).json;
  assert.deepEqual(observed, [
    ['127.0.0.1:4443', '407 Proxy Authentication Required', undefined],
    ['127.0.0.1:4443', '502 Bad Gateway', undefined],
  ]);
  assert.deepEqual([p, d].map(({ status, reason }) => [status, reason]), [
    ['failed', 'connection'], ['failed', 'connection'],
  ]);
  assert.equal(p.detail, `代理需要认证（环境代理 127.0.0.1:${targetPort} → 127.0.0.1:4443，HTTP 407）`);
  assert.equal(d.detail, `代理上游故障（环境代理 127.0.0.1:${targetPort} → 127.0.0.1:4443，HTTP 502）`);
  assert.doesNotMatch(JSON.stringify([p, d]), /proxy-user|proxy-secret|sid-ok-1|d-ok-1/);
  assert.deepEqual((await call(env.origin, 'GET', '/api/platform/accounts')).json, []);
});

test('1098 P 端口资格与登录共用会话核验预算并保留指定出口', async t => {
  const seen = [];
  const env = await startPlatformEnv(t, {
    request(url, options) {
      seen.push([options.timeoutMs, options.egress]);
      return httpGet(url, { ...options, egress: { kind: 'direct' } });
    },
  });
  const egress = { kind: 'port', port: 7911 };
  const result = await env.login.verifySession({ accountUid: '777', cookies: PIXIV, egress });
  assert.deepEqual(seen, [[15000, egress]]);
  assert.equal(result.ok, true);
});
