// M3 SSE 事件集成测试：stream.js 广播原语经真实 http.Server / ServerResponse（真实 socket）验证。
// r5（SR-M3-B13）：§5.1 端点 GET /api/artist-panel/stream 已随首个消费面（前端来源按钮变更消费）
// 落地——raw 路由经真实 createHandler 路由面订阅；广播原语另以直连 subscribe(res) 宿主验证；
// 组合根 main.js 把 publish 注入 account-health 域。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createEventStream, PANEL_CHANGED } from '../../../src/server/artist-panel/stream.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createHandler } from '../../../src/server/http.js';

test('SR-M3-B13 GET /api/artist-panel/stream：raw 路由经真实路由面订阅、panel-changed 事件到达（r5）', async (t) => {
  const stream = createEventStream();
  const routes = createPanelRoutes({ repo: {}, health: null, stream });
  const server = http.createServer(createHandler({ routes, staticRoot: null }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const ac = new AbortController();
  const res = await fetch(`${base}/api/artist-panel/stream`, { signal: ac.signal });
  assert.match(res.headers.get('content-type'), /text\/event-stream/); // r4 上该路径 404 JSON，此处 FAIL
  const reader = res.body.getReader();
  stream.publish(PANEL_CHANGED, { kind: 'account-health', accountId: 1, change: 'normal', at: 1 });
  let text = '';
  for (let i = 0; i < 5 && !/event: panel-changed/.test(text); i += 1) {
    const { value, done } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
  }
  assert.match(text, /event: panel-changed/);
  assert.match(text, /"accountId":1/);
  ac.abort();
  stream.close();
});

test('145/172 panel-changed 事件经真实 ServerResponse 广播，载荷是「变了什么」不推全量', async (t) => {
  const stream = createEventStream();
  const server = http.createServer((req, res) => stream.subscribe(res));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const ac = new AbortController();
  const res = await fetch(base, { signal: ac.signal });
  assert.match(res.headers.get('content-type'), /text\/event-stream/);
  const reader = res.body.getReader();
  stream.publish(PANEL_CHANGED, { kind: 'account-health', accountId: 7, change: 'disable', at: 123 });
  let text = '';
  for (let i = 0; i < 5 && !/event: panel-changed/.test(text); i += 1) {
    const { value, done } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
  }
  assert.match(text, /event: panel-changed/);
  assert.match(text, /"accountId":7/);
  assert.match(text, /"change":"disable"/);
  assert.doesNotMatch(text, /"artists"|"faults":\[/); // 不推全量快照
  ac.abort();
  stream.close();
});

test('§5.2 无订阅者时 publish 不抛错、subscriberCount 可核', () => {
  const stream = createEventStream();
  assert.equal(stream.subscriberCount, 0);
  assert.doesNotThrow(() => stream.publish(PANEL_CHANGED, { kind: 'account-health' }));
});
