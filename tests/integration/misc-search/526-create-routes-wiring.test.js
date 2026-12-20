import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createRoutes } from '../../../src/server/http/routes.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';

// 第二段「接进既有 createRoutes，不要另开监听」的证据：
// 只断言装配面（三条以上端点由 createRoutes 暴露、且接线是 spread 同一工厂），
// 域行为已由 526-batch-persist.test.js 的真实 HTTP 用例覆盖，这里不重复跑。
test('526 装配：杂图搜图端点经既有 createRoutes 暴露，不另开监听', () => {
  const main = fs.readFileSync(new URL('../../../src/server/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /miscSearch[^\n]*createServer\(/);
  assert.match(main, /const miscSearchDomain = createMiscSearchDomain\(\{ db, identityRepo: repo, clock \}\);/);
  assert.match(main, /^\s+miscSearch: miscSearchDomain,$/m);

  const db = new DatabaseSync(':memory:');
  migrate(db);
  const clock = () => 1000;
  // 其余依赖只给 createRoutes 建立闭合路由所需的空壳；本用例只核对杂图端点是否被接线。
  const routes = createRoutes({
    repo: createIdentityRepository(db),
    library: { repo: createLibraryRepository(db), pathConfig: { root: () => '/lib-root' }, scanner: {}, presence: {}, repairApproval: null },
    health: { repo: {} },
    stream: { publish() {}, subscribe() {} },
    societies: null,
    logJournal: {}, logQuery: {}, logDiagnostics: {},
    crawlQueue: {}, portObserver: null,
    crawlRepo: {}, crawlVersions: { listByWork: () => [] },
    db, clock,
    review: {}, ai: {},
    platformRepo: {}, platformLogin: {}, platformClient: () => ({}),
    dpyComputation: { mark: () => ({}) },
    waterfallDomain: { repository: { previewFacts: () => null } },
    similarityDrive: null,
    miscSearch: { createBatch() {}, list() {}, advance() {}, read() {}, thumb() {}, close() {} },
  }, { getServer: () => null, getInflight: () => 0 });
  const paths = routes
    .filter((route) => route.path.startsWith('/api/misc-search/'))
    .map((route) => `${route.method} ${route.path}`)
    .sort();
  assert.deepEqual(paths, [
    'DELETE /api/misc-search/folder',
    'GET /api/misc-search/batches',
    'GET /api/misc-search/batches/:id',
    'GET /api/misc-search/batches/:id/images/:imageId/thumb',
    'GET /api/misc-search/folder',
    'POST /api/misc-search/batches',
    'POST /api/misc-search/batches/:id/advance',
    'POST /api/misc-search/batches/:id/close',
    'PUT /api/misc-search/folder',
  ]);
});
