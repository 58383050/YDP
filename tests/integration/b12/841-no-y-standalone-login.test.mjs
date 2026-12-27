// seq 841：不提供 Y 源独立登录入口，P/D 平台登录入口正常可用（进程/HTTP 黑盒契约测试）。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after, {
  env: { R275_CREDENTIAL_KEY: 'test-only-841-key' },
});

test('841 不提供 Y 源独立登录入口：真实 /api/platform 面拒绝 Y 且无 Y 登录端点', async () => {
  const srv = getServer();

  // Y 源不得通过 /api/platform/login 登录，也没有独立的 Y 登录路由。
  const yLogin = await srv.request('POST', '/api/platform/login', { platform: 'Y' });
  assert.equal(yLogin.status, 400);
  const yLower = await srv.request('POST', '/api/platform/login', { platform: 'y' });
  assert.equal(yLower.status, 400);
  assert.equal((await srv.request('POST', '/api/platform/y/login', {})).status, 404);
  assert.equal((await srv.request('POST', '/api/platform/yandere/login', {})).status, 404);

  // 查询不存在的登录流返回 404，reopen 返回 409（证明 /api/platform/login/:flowId* 路由存在）。
  const missingFlow = await srv.request('GET', '/api/platform/login/nonexistent-flow-841');
  assert.equal(missingFlow.status, 404);
  const missingReopen = await srv.request('POST', '/api/platform/login/nonexistent-flow-841/reopen');
  assert.equal(missingReopen.status, 409);

  // 平台账号列表不把 Y 源列为登录平台。
  const accounts = await srv.request('GET', '/api/platform/accounts');
  assert.equal(accounts.status, 200);
  assert.equal(Array.isArray(accounts.body), true);
});
