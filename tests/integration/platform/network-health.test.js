// B02 M3 集成：代理线路验证与故障分类（§11 行 11；seq 1094/49）+ 端口出口通道（行 10 传输面）。
// 本地 CONNECT 假代理两线路（健康/故障）+ 假源站；egress=proxy 与 egress=port 分属两规则族
// （network-health / port-pool），共用唯一通道 http-get 与同一分类器，互不替代。
// 403/429 不被任何自愈路径绕过：源站授权故障不是线路故障，不触发换线。
import test from 'node:test';
import assert from 'node:assert/strict';
import { fakePixiv, fakeMoebooru, fakeProxyLine } from './_fixture.js';
import { verifyLine, pickHealthyLine, isLineFault } from '../../../src/server/platform/network-health.js';
import { httpGet } from '../../../src/server/platform/http-get.js';

test('§11 行 11：健康线——隧道/转发→源站到达→响应解析全程真实发生', async (t) => {
  const origin = await fakeMoebooru(t, { posts: [{ id: 1, md5: 'a' }] });
  const line = await fakeProxyLine(t, { mode: 'health' });
  const verdict = await verifyLine(line, `${origin.origin}/post.json?limit=1`);
  assert.equal(verdict.ok, true);
  assert.equal(verdict.outcome, 'ok');
  assert.equal(verdict.lineFault, false);
  assert.ok(line.state.connects + line.state.forward.length >= 1, '转发/隧道日志');
  assert.ok(origin.requests.some((r) => r.path === '/post.json'), '源站请求日志');
});

test('§11 行 11：故障线——CONNECT 断开/超时 → lineFault=true；安全回退不采用故障线', async (t) => {
  const origin = await fakeMoebooru(t, {});
  const fault = await fakeProxyLine(t, { mode: 'fault' });
  const verdict = await verifyLine(fault, `${origin.origin}/post.json?limit=1`);
  assert.equal(verdict.ok, false);
  assert.equal(verdict.outcome, 'connection');
  assert.equal(verdict.lineFault, true);
  assert.equal(isLineFault('http_403'), false, '源站授权故障不是线路故障');
  assert.equal(isLineFault('http_429'), false);
  assert.equal(isLineFault('timeout'), true);
  // 切换：健康线在列表中优先被采用；全故障 → null（不采用故障线）
  const health = await fakeProxyLine(t, { mode: 'health' });
  const picked = await pickHealthyLine([fault, health], `${origin.origin}/post.json?limit=1`);
  assert.equal(picked.line, health);
  const none = await pickHealthyLine([fault, fault], `${origin.origin}/post.json?limit=1`);
  assert.equal(none.line, null);
});

test('§11 行 10 传输面：egress={kind:"port"} 经本地监听以代理绝对形式转发至源站', async (t) => {
  const origin = await fakePixiv(t);
  origin.state.illustIds = ['777'];
  const listener = await fakeProxyLine(t, { mode: 'health' }); // 同型转发监听（端口池测试 helper 形态）
  const res = await httpGet(`${origin.origin}/ajax/user/777/profile/all`, {
    timeoutMs: 8000,
    headers: { cookie: 'PHPSESSID=777_sid-ok-1' },
    egress: { kind: 'port', port: listener.port },
  });
  assert.equal(res.ok, true);
  assert.deepEqual(JSON.parse(res.body).body.illustIds, ['777']);
  assert.ok(listener.state.connects + listener.state.forward.length >= 1, '转发监听日志');
  assert.ok(origin.requests.length > 0, '源站请求日志（路径可达）');
});

test('§11 行 11：源站 403 与出口故障分类可区分（共用同一分类器）', async (t) => {
  const origin403 = await fakeMoebooru(t, { mode: '403' });
  const health = await fakeProxyLine(t, { mode: 'health' });
  const verdict = await verifyLine(health, `${origin403.origin}/post.json?limit=1`);
  assert.equal(verdict.outcome, 'http_403');
  assert.equal(verdict.ok, false);
  assert.equal(verdict.lineFault, false, '403 不判线路故障——403/429 不被自愈绕过');
});

test('49 (3) 负向：真实运行服务无「测连通」诊断入口，且正常健康/端口路由可用', async (t) => {
  const { startServer } = await import('../../helpers/server-contract.mjs');
  const app = await startServer(t, { prefix: 'r275-49-neg-' });
  for (const p of [
    '/api/platform/connectivity',
    '/api/platform/diagnose',
    '/api/platform/test-conn',
    '/api/platform/ping-test',
    '/api/network/ping',
    '/api/network/diagnose',
  ]) {
    assert.equal((await app.request('GET', p)).status, 404, `GET ${p} 不得存在`);
    assert.equal((await app.request('POST', p, {})).status, 404, `POST ${p} 不得存在`);
  }
  const health = await app.request('GET', '/api/health');
  assert.equal(health.status, 200);
  const conn = await app.request('GET', '/api/platform/connection');
  assert.equal(conn.status, 200);
});
