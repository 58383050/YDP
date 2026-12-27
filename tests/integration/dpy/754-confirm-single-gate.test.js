// B05 M5 整改 r4c（R2-B09）：确认门槛只有一处权威——路由层拒绝未确认请求且零写；
// 确认通过后直接进入编排执行链。
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../helpers/server-contract.mjs';

test('754 确认门槛只在路由：未确认拒绝且零写；确认后直达执行链', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();

  const r1 = await srv.request('POST', '/api/waterfall/dpy/mark', { anchorWorkId: 2, confirmed: false });
  assert.equal(r1.status, 400);
  assert.equal(r1.body.error, 'confirmation_required');

  const r2 = await srv.request('POST', '/api/waterfall/dpy/mark', { anchorWorkId: 2 });
  assert.equal(r2.status, 400);
  assert.equal(r2.body.error, 'confirmation_required');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dpy_computation').get().n, 0);

  // 确认通过后不再被确认门槛拦截，直达编排（当前组合根未接账号提供方，返回 503）。
  const r3 = await srv.request('POST', '/api/waterfall/dpy/mark', { anchorWorkId: 2, confirmed: true });
  assert.equal(r3.status, 503);
  assert.equal(r3.body.error, 'dpy_account_provider_unavailable');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dpy_computation').get().n, 0);
});
