import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';

test('918 不自动切换到热门/收藏/按标签作品流：真实瀑布流路由无切换入口', (t) => {
  const dir = '/tmp/r275-b12-918';
  const db = openDatabase(`${dir}.db`);
  migrate(db);
  t.after(() => {
    db.close();
    try {
      const fs = require('node:fs');
      fs.rmSync(`${dir}.db`, { force: true });
    } catch { /* absent */ }
  });
  const domain = createWaterfallDomain({
    db,
    identityRepo: { listArtists: () => [], getArtist: () => null, listAllAccounts: () => [], listSelection: () => [] },
    crawlRepo: { listTasks: () => [], listRoundIds: () => [] },
    libraryRepo: { listAllFiles: () => [] },
    adapterRegistry: { getState: () => null },
    clock: () => 1700000000000,
  });
  const routes = createWaterfallRoutes({ domain, reveal: null });
  assert.deepEqual(
    routes.filter((route) => /hot|favorite|tag[-_]?stream|auto[-_]?switch/i.test(route.path)).map((route) => route.path),
    [],
  );
  assert.deepEqual(routes.map((route) => route.path).sort(), [
    '/api/waterfall',
    '/api/waterfall/download-states',
    '/api/waterfall/new-site/ack',
    '/api/waterfall/page',
    '/api/waterfall/refresh',
    '/api/waterfall/reveal',
    '/api/waterfall/similarity/round',
    '/api/waterfall/similarity/rounds',
    '/api/waterfall/tag-cn',
  ].sort());
});
