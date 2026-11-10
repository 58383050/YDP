// B02 M7：连接状态通道服务面（seq 815/816）。
// 判据＝ping 端点语义唯一实现；无离线指令队列、无重放、无服务端第二状态机。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createConnectionState } from '../../../src/server/platform/connection-state.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';

test('815/816 服务面枚举：仅 ping 一个动作，无队列/重放/状态机面', () => {
  const conn = createConnectionState();
  assert.deepEqual(Object.keys(conn), ['ping']);
});

test('815 ping 语义：可达即 {connected:true}，恰一字段、无额外承诺', () => {
  const conn = createConnectionState();
  assert.deepEqual(conn.ping(), { connected: true });
});

test('815/816 端点装配：connection 注入即暴露 GET /api/platform/connection；缺注入则端点缺席', () => {
  const withConn = createPlatformRoutes({
    db: null,
    repo: {},
    login: {},
    connection: createConnectionState(),
  });
  const connRoute = withConn.find((r) => r.path === '/api/platform/connection');
  assert.ok(connRoute, '注入后必须暴露 connection 端点');
  assert.equal(connRoute.method, 'GET');
  assert.deepEqual(connRoute.handler(), { connected: true });

  const withoutConn = createPlatformRoutes({ db: null, repo: {}, login: {} });
  assert.equal(
    withoutConn.find((r) => r.path === '/api/platform/connection'),
    undefined,
    '未注入时端点缺席（不给不存在的东西加判定）'
  );
});

test('816 无离线指令队列：connection-state 模块无队列/缓存/重放结构（仅一个纯函数面）', () => {
  // 行为面核验：ping 是纯应答，无任何可积累状态（连续调用无差异、无句柄）。
  const conn = createConnectionState();
  const a = conn.ping();
  const b = conn.ping();
  assert.deepEqual(a, b);
  assert.equal(typeof a, 'object');
  assert.deepEqual(Object.getOwnPropertyNames(conn), ['ping']);
});
