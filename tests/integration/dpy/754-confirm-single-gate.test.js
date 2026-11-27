// B05 M5 整改 r4c（R2-B09）：确认门槛只有一处权威——路由层保证后，编排不再复判。
// 用例同时锁住两条行为：路由拒绝未确认请求；编排对已过路由的调用不设第二道判定。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';
import { createDpyRoutes } from '../../../src/server/dpy/routes.js';

function setup() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const computation = createDpyComputation({
    repository,
    identityRepo: { listSelection: () => [7], listAccounts: () => [{ platform: 'Y', accountUid: 'y1' }] },
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 200,
    accountBoundaryOf: () => ({ ok: true }),
  });
  const [route] = createDpyRoutes({ computation });
  return { db, repository, computation, route };
}

test('754 确认门槛只在路由：未确认拒绝且零写', () => {
  const { db, route } = setup();
  assert.throws(() => route.handler({ body: { anchorWorkId: 2, confirmed: false } }), (err) => err.status === 400 && err.message === 'confirmation_required');
  assert.throws(() => route.handler({ body: { anchorWorkId: 2 } }), (err) => err.status === 400);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dpy_computation').get().n, 0);
});

test('754 编排不重复判定：路由放行后同一入参直达唯一执行链', () => {
  const { db, computation, route } = setup();
  const result = route.handler({ body: { anchorWorkId: 2, confirmed: true } });
  assert.ok(Number.isInteger(result.computationId));
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dpy_computation').get().n, 1);
  // 编排只做「确认后的编排」：确认标志不是它的输入，路由已保证该不变量。
  assert.ok(Number.isInteger(computation.mark({ anchorWorkId: 2 }).computationId));
});
