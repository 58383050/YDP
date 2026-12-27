// seq 60 HTTP 入口：POST /api/sources/:source/disable|enable 是单源开关的唯一用户面；
// 本文件经真实服务进程从 HTTP 侧回归关闭/启用往返与基础源 P/Y/D 拒绝。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getApp = createSharedServer(before, after, {
  prefix: 'r275-60-source-toggle-',
  prepare: async () => {},
});

test('60 HTTP 单源关闭/启用往返；基础源 P/Y/D 拒绝', async () => {
  const app = getApp();
  const db = app.openDb();
  db.prepare(
    "INSERT OR REPLACE INTO source_adapter (source, state, target_domain) VALUES ('X', 'active', 'https://x.example')",
  ).run();
  db.close();

  const disabled = await app.request('POST', '/api/sources/X/disable');
  assert.equal(disabled.status, 200);
  assert.deepEqual(disabled.body, { source: 'X', state: 'disabled', targetDomain: 'https://x.example' });
  const listAfterDisable = await app.request('GET', '/api/sources');
  assert.equal(listAfterDisable.status, 200);
  assert.equal(listAfterDisable.body.sources.find((r) => r.source === 'X')?.state, 'disabled');

  const enabled = await app.request('POST', '/api/sources/X/enable');
  assert.equal(enabled.status, 200);
  assert.deepEqual(enabled.body, { source: 'X', state: 'active', targetDomain: 'https://x.example' });
  const listAfterEnable = await app.request('GET', '/api/sources');
  assert.equal(listAfterEnable.body.sources.find((r) => r.source === 'X')?.state, 'active');

  for (const baseSource of ['P', 'Y', 'D']) {
    const rejected = await app.request('POST', `/api/sources/${baseSource}/disable`);
    assert.equal(rejected.status, 400, baseSource);
    assert.equal(rejected.body.error, 'base_source_not_closable', baseSource);
  }

  const unknown = await app.request('POST', '/api/sources/NOPE/disable');
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.error, 'unknown_source');
});
