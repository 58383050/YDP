import test from 'node:test';
import assert from 'node:assert/strict';
import { createDpyRoutes } from '../../../src/server/dpy/routes.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

// GM-046：确认之后不额外构造撤销机制——没有撤销/回滚端点，也没有撤销编排入口。
test('754 不额外构造撤销机制：端点与编排都只有 mark／resume', () => {
  const routes = createDpyRoutes({ computation: { mark: () => ({}), resume: () => {} } });
  assert.deepEqual(routes.map((route) => route.path), ['/api/waterfall/dpy/mark']);
  const computation = createDpyComputation({
    repository: {},
    identityRepo: { listSelection: () => [], listAccounts: () => [] },
    pagesOf: () => [],
    postedAtOf: () => null,
    accountBoundaryOf: () => ({ ok: true }),
  });
  assert.deepEqual(Object.keys(computation).sort(), ['mark', 'resume']);
});
