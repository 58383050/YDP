// seq 49（G-CAND-54）：保留 S06-B 自动网络自愈——线路验证与切换进入生产会话核验链；
// 只有出口侧线路故障才换线，403/429 等源站授权/限流不得借换线绕过，也不额外发探测请求。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { call, fakeProxyLine, startPlatformEnv } from './_fixture.js';
import { listenFree } from '../_listen.js';
import { httpGet } from '../../../src/server/platform/http-get.js';

const PIXIV = 'cf_clearance=p-test==; PHPSESSID=777_sid-ok-1; preference=a=b';

function proxyEnv(t, proxy) {
  const values = { http_proxy: proxy, https_proxy: proxy, no_proxy: '' };
  const previous = Object.fromEntries(Object.keys(values).map((name) => [name, process.env[name]]));
  Object.assign(process.env, values);
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
}

async function closedPort(t) {
  const listener = http.createServer();
  const port = await listenFree(listener);
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

test('49 环境代理线路故障时用真实会话核验切到直连，且不额外发探测请求', async (t) => {
  const dead = await closedPort(t);
  proxyEnv(t, `http://127.0.0.1:${dead}`);
  const attempts = [];
  const env = await startPlatformEnv(t, {
    request(url, options) {
      attempts.push(options.egress);
      return httpGet(url, options);
    },
  });
  const { json } = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P', cookie: PIXIV });
  assert.equal(json.status, 'success');
  assert.deepEqual(attempts, [
    { kind: 'proxy', url: `http://127.0.0.1:${dead}/` },
    { kind: 'direct' },
  ]);
  assert.equal(env.fakeP.requests.filter((r) => r.path === '/').length, 1, '直连核验成功即收口');
});

test('49 源站 403 不是线路故障：停在当前线路，不切直连、不绕过授权', async (t) => {
  const proxy = await fakeProxyLine(t);
  proxyEnv(t, proxy.url);
  const attempts = [];
  const env = await startPlatformEnv(t, {
    request(url, options) {
      attempts.push(options.egress);
      return httpGet(url, options);
    },
  });
  env.fakeP.state.homeForbidden = true;
  const { json } = await call(env.origin, 'POST', '/api/platform/login', { platform: 'P', cookie: PIXIV });
  assert.equal(json.status, 'failed');
  assert.equal(json.reason, 'status_403');
  assert.equal(attempts.length, 1, '403 后不得再试后备直连');
  assert.equal(attempts[0].kind, 'proxy');
});
