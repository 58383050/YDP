// seq 60 HTTP 入口：POST /api/sources/:source/disable|enable 是单源开关的唯用户面；
// 本文件从 HTTP 侧回归关闭/启用往返与基础源 P/Y/D 拒绝。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createSourceRoutes } from '../../../src/server/platform/source-routes.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';

async function boot(t) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  createPriorityResolver(db).registerNewSource('X');
  db.prepare("UPDATE source_adapter SET state = 'active', target_domain = 'https://x.example' WHERE source = 'X'").run();
  const registry = createAdapterRegistry(db);
  const server = http.createServer(createHandler({
    routes: createSourceRoutes({ registry }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return { base: `http://127.0.0.1:${port}`, registry };
}

async function post(base, path) {
  const res = await fetch(base + path, { method: 'POST' });
  return { status: res.status, body: await res.json() };
}

test('60 HTTP 单源关闭/启用往返；基础源 P/Y/D 拒绝', async (t) => {
  const { base, registry } = await boot(t);

  const disabled = await post(base, '/api/sources/X/disable');
  assert.equal(disabled.status, 200);
  assert.deepEqual(disabled.body, { source: 'X', state: 'disabled', targetDomain: 'https://x.example' });
  assert.equal(registry.getState('X').state, 'disabled');

  const enabled = await post(base, '/api/sources/X/enable');
  assert.equal(enabled.status, 200);
  assert.equal(enabled.body.state, 'active');
  assert.equal(registry.getState('X').state, 'active');

  for (const baseSource of ['P', 'Y', 'D']) {
    const rejected = await post(base, `/api/sources/${baseSource}/disable`);
    assert.equal(rejected.status, 400, baseSource);
    assert.equal(rejected.body.error, 'base_source_not_closable', baseSource);
  }

  const unknown = await post(base, '/api/sources/NOPE/disable');
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.error, 'unknown_source');
});
