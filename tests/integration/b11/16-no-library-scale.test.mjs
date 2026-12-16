import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createSurfaceScan } from '../../helper/b11-surface-scan.mjs';
import { createRoutes } from '../../../src/server/http/routes.js';
import { createHandler } from '../../../src/server/http.js';
import { migrate } from '../../../src/server/db.js';
import { listenFree } from '../_listen.js';
import { checkedStat, retainedCount } from '../../../src/server/crawl/counters.js';
import { createPathConfig } from '../../../src/server/library/path-config.js';
import { KPI_LABELS } from '../../../src/web/dashboard/labels.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const scan = createSurfaceScan(ROOT);
const SCALE_NAME = /^(?:(?:by|per)[_-]?(?:source|artist|work|图源|画师|作品)|.*(?:library|gallery|图库|作品|画师|图源|artist|source|works?|count|total|规模|数量|总量|总数).*)$/i;
const FIELD_KEY = (path, field) => `${path} ${field}`;

const RETAINED_FIELDS = new Map([
  ['/api/dashboard/overview $.managed', '当前托管抓取范围内的画师数'],
  ['/api/dashboard/overview $.tasks', '累计抓取任务数'],
  ['/api/dashboard/overview $.queued', '排队抓取任务数'],
  ['/api/dashboard/overview $.running', '执行中抓取任务数'],
  ['/api/dashboard/overview $.yielding', '让位中抓取任务数'],
  ['/api/dashboard/overview $.done', '已完成抓取任务数'],
  ['/api/dashboard/overview $.failed', '待重试及终止的失败抓取任务数'],
  ['/api/dashboard/overview $.asOf', '抓取总览取数时间'],
  ['/api/logs $.total', '错误诊断分页总数，属于运行诊断而非图库规模'],
  ['/api/dashboard/tasks $.windowMs', '默认任务清单的 24h 时间窗常量，属于任务进度口径'],
  ['/api/dashboard/tasks/:id $.tasks[*].failCount', '任务卡真实失败次数，属于抓取任务进度'],
  ['/api/dashboard/tasks/:id $.tasks[*].cardCount', '本轮该画师真实在册卡片数，属于抓取进度'],
  ['/api/dashboard/tasks/:id $.tasks[*].progress.count', '任务进度 JSON 的当前步计数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.tasks[*].progress.total', '任务进度 JSON 的总步数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.allTasks[*].failCount', '全量任务卡真实失败次数，属于抓取任务进度'],
  ['/api/dashboard/tasks/:id $.allTasks[*].cardCount', '全量任务卡本轮卡片数，属于抓取进度'],
  ['/api/dashboard/tasks/:id $.allTasks[*].progress.count', '全量任务进度 JSON 的当前步计数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.allTasks[*].progress.total', '全量任务进度 JSON 的总步数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.sourceProgress[*].checked', '各来源已核对数，属于抓取来源进度'],
  ['/api/dashboard/tasks/:id $.detail.sourceProgress[*].retained', '各来源可信新增，属于抓取来源进度'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.sources[*].newCount', '最近一轮各来源可信新增，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.sources[*].checked', '最近一轮各来源已核对数，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.sources[*].newPages', '最近一轮各来源新增页数，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.sources[*].dupPages', '最近一轮各来源重复页数，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.sources[*].completeWorks', '最近一轮各来源完整作品数，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.sources[*].partialWorks', '最近一轮各来源部分作品数，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.sources[*].pendingPages', '最近一轮各来源待确认页数，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.summary.kpis[*].value', '整轮三固定重点 KPI 值，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.lastRound.summary.rows[*].value', '整轮核对、保留、待确认与未知数，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.sources[*].checked', '历史轮各来源已核对数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.sources[*].retained', '历史轮各来源可信新增，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.sources[*].newPages', '历史轮各来源新增页数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.sources[*].dupPages', '历史轮各来源重复页数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.sources[*].completeWorks', '历史轮各来源完整作品数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.sources[*].partialWorks', '历史轮各来源部分作品数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.sources[*].pendingPages', '历史轮各来源待确认页数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.sources[*].checked', '历史轮本画师已核对数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.sources[*].retained', '历史轮本画师可信新增，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.sources[*].newPages', '历史轮本画师新增页数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.sources[*].dupPages', '历史轮本画师重复页数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.sources[*].completeWorks', '历史轮本画师完整作品数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.sources[*].partialWorks', '历史轮本画师部分作品数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.sources[*].pendingPages', '历史轮本画师待确认页数，属于抓取运行计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].snapshot.kpis[*].value', '历史轮总览 KPI 值，属于本轮抓取计数'],
  ['/api/dashboard/tasks/:id $.detail.historyRounds[*].artistSnapshot.kpis[*].value', '历史轮本画师 KPI 值，属于本轮抓取计数'],
  ['/api/dashboard/ports $.ports[*].checked', '端口观察记录已核对数，属于端口运行状态'],
  ['/api/dashboard/ports $.ports[*].retained', '端口观察记录可信新增，属于端口运行状态'],
  ['/api/dashboard/runtime $.ports[*].checked', '运行面板端口已核对数，属于端口运行状态'],
  ['/api/dashboard/runtime $.ports[*].retained', '运行面板端口可信新增，属于端口运行状态'],
  ['/api/dashboard/results $.page', '当前成果页页码，属于抓取成果分页'],
  ['/api/dashboard/results $.pageSize', '当前成果页大小，属于抓取成果分页'],
  ['/api/dashboard/results $.pageCount', '当前成果集合页数，属于抓取成果分页'],
  ['/api/dashboard/results $.total', '当前批次画师参与记录数，属于抓取成果分页'],
  ['/api/dashboard/results $.overview.scope.taskScopes', '当前批次真实参与记录数，属于抓取范围事实'],
  ['/api/dashboard/results $.overview.kpis[*].value', '当前批次三固定重点 KPI 值，属于本轮抓取计数'],
  ['/api/review/items $.counts.total', '待核条目总数，属于审核工作台队列'],
  ['/api/review/items $.counts.open', '待核未处理数，属于审核工作台队列'],
  ['/api/artist-panel $.counts.total', '侧栏已载入画师行数，属于当前列表长度'],
  ['/api/settings/preference-package $.formatVersion', '偏好包格式版本，属于导出文件格式'],
  ['/api/notifications $.runId', '通知卡运行标识，不属于图库规模'],
  ['/api/platform/ports $[*].port', '账号管理的代理端口号'],
]);

function numericFields(body, path = '$') {
  if (Array.isArray(body)) return body.flatMap((item, index) => numericFields(item, `${path}[${index}]`));
  if (body && typeof body === 'object') {
    return Object.entries(body).flatMap(([key, item]) => [
      ...(typeof item === 'number' ? [{ field: `${path}.${key}`, value: item }] : []),
      ...numericFields(item, `${path}.${key}`),
    ]);
  }
  return [];
}

function retainedFor(routePath, field) {
  const exact = FIELD_KEY(routePath, field);
  if (RETAINED_FIELDS.has(exact)) return exact;
  for (const key of RETAINED_FIELDS.keys()) {
    const [allowedPath, allowedField] = key.split(' ');
    if (allowedPath !== routePath || !allowedField.includes('[*]')) continue;
    const pattern = new RegExp(`^${allowedField.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\[\\\*\\\]/g, '\\[\\d+\\]')}$`);
    if (pattern.test(field)) return key;
  }
  return null;
}

const SCALE_FIELD = (routePath, field, value) => {
  const leaf = field.split('.').at(-1);
  return typeof value === 'number' && !retainedFor(routePath, field) && SCALE_NAME.test(leaf);
};

test('B11-seq16 判据自检：坏键命中且保留字段不命中', () => {
  for (const field of ['$.libraryTotal', '$.byArtist', '$.totalWorks']) {
    assert.equal(SCALE_FIELD('/api/dashboard/results', field, 120), true, `${field} 必须命中`);
  }
  assert.equal(SCALE_FIELD('/api/dashboard/results', '$.total', 120), false, '白名单 $.total 不得命中');
  assert.equal(SCALE_FIELD('/api/dashboard/results', '$.page', 1), false, '保留分页键 $.page 不得命中');
  assert.equal(SCALE_FIELD('/api/dashboard/results', '$.pageSize', 20), false, '保留分页键 $.pageSize 不得命中');
  assert.equal(SCALE_FIELD('/api/health', '$.health', 'ok'), false, '$.health 不得命中');
});

test('B11-seq16 无图库规模统计入口且保留抓取计数', async (t) => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  migrate(db);
  const { routes, seen } = await scan.jsonRouteBodies({
    createRoutes, createHandler, db, listenFree,
  });
  const registered = routes.map((route) => `${route.method} ${route.path}`);
  assert.equal(seen.length > 0, true, '必须看到 createRoutes() 真实登记并返回的 GET JSON');
  const libraryRoutes = routes
    .filter((route) => route.path.startsWith('/api/library'))
    .map((route) => `${route.method} ${route.path}`);
  assert.deepEqual(libraryRoutes, ['GET /api/library/status', 'POST /api/library/root', 'POST /api/library/backup-dir', 'POST /api/library/backup-dir/reset', 'POST /api/library/package-root', 'POST /api/library/rescan', 'POST /api/library/redownload', 'POST /api/library/repair/:id/apply'], '库域只允许现存路径');
  for (const entry of seen) {
    if (entry.path.startsWith('/api/library')) {
      assert.notEqual(entry.status, 500, `${entry.path} 不得把服务端错误当作守卫通过路径`);
    }
    if (entry.path === '/api/library/status') {
      assert.deepEqual(Object.keys(entry.body), [], '/api/library/status 只允许现存状态字段');
    }
  }
  const unlisted = seen.flatMap(({ path, body }) =>
    numericFields(body)
      .filter(({ field }) => !retainedFor(path, field))
      .map(({ field, value }) => `${FIELD_KEY(path, field)}${SCALE_FIELD(path, field, value) ? ' [scale-name]' : ''}`));
  assert.deepEqual(unlisted, [], '每个数值字段必须逐项登记在 (path, field) 白名单，禁止路径级放行；[scale-name] 表示同时命中图库规模命名');
  const stateHits = scan.codeHits(scan.sourceFiles('src'), 'libraryStats|library_stats|artistStats|artist_stats');
  assert.deepEqual(stateHits, [], '图库规模统计状态不得在源码登记');

  const repo = {
    ensureConfig() {},
    getConfig: () => ({
      libraryRoot: new URL('../../../library', import.meta.url).pathname,
      backupDir: new URL('../../../library_backup', import.meta.url).pathname,
      backupDirSource: 'default',
      backupHistory: '[]',
      packageRoot: '',
      pendingRoot: '',
      migrationState: 'idle',
    }),
  };
  const registeredState = createPathConfig({ repo, initialRoot: repo.getConfig().libraryRoot }).status();
  assert.deepEqual(Object.keys(registeredState), [
    'root', 'backupDir', 'backupDirSource', 'backupHistory', 'packageRoot', 'pendingRoot',
    'migrationState', 'paused', 'pauseReasons', 'pathAvailable',
  ], 'status 键集合只含本机路径/闸门事实');
  assert.equal(/count|total|statistics|stats/i.test(Object.keys(registeredState).join(',')), false);
  assert.deepEqual(Object.keys(KPI_LABELS), ['newPages', 'completeWorks', 'partialWorks'], 'S04 KPI 只承载本轮抓取口径');

  const namedRoutes = new Set(routes.map((route) => `${route.method} ${route.path}`));
  for (const retained of ['GET /api/dashboard/tasks', 'GET /api/dashboard/results', 'POST /api/crawl/rescan']) {
    assert.equal(namedRoutes.has(retained), true, `保留抓取进度／状态端点 ${retained}`);
  }
  const health = seen.find((entry) => entry.path === '/api/health');
  assert.deepEqual(health, { path: '/api/health', status: 200, body: { status: 'ok' } });
  const logs = seen.find((entry) => entry.path === '/api/logs');
  assert.equal(logs?.status, 200, '错误诊断 GET /api/logs 仍在');

  assert.deepEqual(checkedStat({ ids: [21, 21, 22], batchReliable: true }), { count: 2, reliable: true });
  assert.deepEqual(checkedStat({ ids: [21, 22], batchReliable: false }), { count: null, reliable: false });
  assert.equal(retainedCount({
    recorded: [{ source: 'Y', workId: 21 }, { source: 'Y', workId: 21 }, { source: 'Y', workId: 22 }],
    prior: [{ source: 'Y', workId: 21 }],
  }), 1, '保留数按作品身份去重并扣除先前已登记');
});
