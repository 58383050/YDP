import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';
import { createDpyRoutes } from '../../../src/server/dpy/routes.js';

test('754 确认门槛只在路由：未确认拒绝，编排不再复判', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const computation = createDpyComputation({
    repository,
    identityRepo: { listSelection: () => [], listAccounts: () => [] },
    pagesOf: () => [],
    postedAtOf: () => 200,
    accountBoundaryOf: () => ({ ok: true }),
  });
  const [route] = createDpyRoutes({ computation });
  assert.throws(() => route.handler({ body: { anchorWorkId: 2, confirmed: false } }), (err) => err.status === 400);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dpy_computation').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM dpy_target').get().n, 0);
});
