import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createSharedServer, REPO_ROOT } from '../../helpers/server-contract.mjs';
import { KPI_LABELS } from '../../../src/web/dashboard/labels.js';

const SCALE_NAME = /^(?:(?:by|per)[_-]?(?:source|artist|work|图源|画师|作品)|.*(?:library|gallery|图库|作品|画师|图源|artist|source|works?|count|total|规模|数量|总量|总数).*)$/i;
const FIELD_KEY = (routePath, field) => `${routePath} ${field}`;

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
  ['/api/dashboard/ports $.ports[*].checked', '端口观察记录已核对数，属于端口运行状态'],
  ['/api/dashboard/ports $.ports[*].retained', '端口观察记录可信新增，属于端口运行状态'],
  ['/api/dashboard/ports $.asOf', '端口观察快照取数时间'],
  ...['pixiv[*]', 'other[*]', 'draft'].flatMap((group) => [
    ...(group === 'draft' ? [] : [
      [`/api/dashboard/ports $.${group}.port`, '端口观察项的本地代理端口号'],
      [`/api/dashboard/ports $.${group}.queued`, '端口观察项的当前排队请求数'],
    ]),
    [`/api/dashboard/ports $.${group}.window.ok`, '端口时间窗成功请求数'],
    [`/api/dashboard/ports $.${group}.window.clientError`, '端口时间窗 4xx 请求数'],
    [`/api/dashboard/ports $.${group}.window.serverError`, '端口时间窗 5xx 请求数'],
    [`/api/dashboard/ports $.${group}.window.rateLimited`, '端口时间窗 429 限流请求数'],
    [`/api/dashboard/ports $.${group}.window.networkError`, '端口时间窗网络错误请求数（非图库规模）'],
    [`/api/dashboard/ports $.${group}.window.inFlight`, '端口时间窗在途请求数'],
    [`/api/dashboard/ports $.${group}.run.429`, '端口本轮累计 429 限流数'],
    [`/api/dashboard/ports $.${group}.run.ok`, '端口本轮累计成功请求数'],
    [`/api/dashboard/ports $.${group}.run.4xx`, '端口本轮累计 4xx 错误数'],
    [`/api/dashboard/ports $.${group}.run.5xx`, '端口本轮累计 5xx 错误数'],
    [`/api/dashboard/ports $.${group}.run.network_error`, '端口本轮累计网络错误数（非图库规模）'],
  ]),
  ['/api/review/items $.counts.total', '待核条目总数，属于审核工作台队列'],
  ['/api/review/items $.counts.open', '待核未处理数，属于审核工作台队列'],
  ['/api/artist-panel $.counts.total', '侧栏已载入画师行数，属于当前列表长度'],
  ['/api/settings/preference-package $.formatVersion', '偏好包格式版本，属于导出文件格式'],
  ['/api/notifications $.runId', '通知卡运行标识，不属于图库规模'],
  ['/api/platform/ports $[*].port', '账号管理的代理端口号'],
]);

function webFiles(dir = path.join(REPO_ROOT, 'src', 'web')) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...webFiles(full));
    else if (/\.(js|mjs|vue)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function numericFields(body, fieldPath = '$') {
  if (Array.isArray(body)) return body.flatMap((item, index) => numericFields(item, `${fieldPath}[${index}]`));
  if (body && typeof body === 'object') {
    return Object.entries(body).flatMap(([key, item]) => [
      ...(typeof item === 'number' ? [{ field: `${fieldPath}.${key}`, value: item }] : []),
      ...numericFields(item, `${fieldPath}.${key}`),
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
  assert.equal(SCALE_FIELD('/api/logs', '$.total', 120), false, '白名单 $.total 不得命中');
  assert.equal(SCALE_FIELD('/api/review/items', '$.counts.total', 10), false, '保留审核队列键不得命中');
  assert.equal(SCALE_FIELD('/api/health', '$.health', 'ok'), false, '$.health 不得命中');
});

const getServer = createSharedServer(before, after, { prefix: 'r275-b11-seq16-' });

test('B11-seq16 无图库规模统计入口且保留抓取计数', async () => {
  const srv = getServer();

  // 禁止的图库规模统计端点均不得注册。
  for (const routePath of [
    '/api/library/stats',
    '/api/library/statistics',
    '/api/library/counts',
    '/api/library/summary',
    '/api/artists/stats',
    '/api/stats',
    '/api/statistics',
  ]) {
    const res = await srv.request('GET', routePath);
    assert.equal(res.status, 404, `不得注册图库规模统计端点：${routePath}`);
  }

  const probePaths = [
    '/api/health',
    '/api/logs',
    '/api/dashboard/ports',
    '/api/review/items',
    '/api/artist-panel',
    '/api/settings/preference-package',
    '/api/notifications',
    '/api/platform/ports',
    '/api/library/status',
  ];

  const seen = [];
  for (const routePath of probePaths) {
    const res = await srv.request('GET', routePath);
    assert.notEqual(res.status, 500, `${routePath} 不得把服务端错误当作守卫通过路径`);
    assert.equal(res.status, 200, `${routePath} 应正常返回 200`);
    seen.push({ path: routePath, status: res.status, body: res.body });
  }

  const libStatus = seen.find((entry) => entry.path === '/api/library/status');
  assert.deepEqual(
    Object.keys(libStatus.body?.status ?? {}),
    [
      'root', 'backupDir', 'backupDirSource', 'backupHistory', 'packageRoot', 'pendingRoot',
      'migrationState', 'paused', 'pauseReasons', 'pathAvailable',
    ],
    '/api/library/status 只含本机路径/闸门事实',
  );
  assert.equal(/count|total|statistics|stats/i.test(Object.keys(libStatus.body.status).join(',')), false);

  const unlisted = seen.flatMap(({ path: routePath, body }) =>
    numericFields(body)
      .filter(({ field }) => !retainedFor(routePath, field))
      .map(({ field, value }) => `${FIELD_KEY(routePath, field)}${SCALE_FIELD(routePath, field, value) ? ' [scale-name]' : ''}`));
  assert.deepEqual(unlisted, [], '每个数值字段必须逐项登记在 (path, field) 白名单，禁止路径级放行；[scale-name] 表示同时命中图库规模命名');

  for (const file of webFiles()) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(/libraryStats|library_stats|artistStats|artist_stats/.test(text), false, `${path.relative(REPO_ROOT, file)} 不得登记图库规模统计状态`);
  }

  assert.deepEqual(Object.keys(KPI_LABELS), ['newPages', 'completeWorks', 'partialWorks'], 'S04 KPI 只承载本轮抓取口径');

  const health = seen.find((entry) => entry.path === '/api/health');
  assert.deepEqual(health.body, { status: 'ok' });

  const logs = seen.find((entry) => entry.path === '/api/logs');
  assert.equal(logs?.status, 200, '错误诊断 GET /api/logs 仍在');

  const rescanProbe = await srv.request('POST', '/api/crawl/rescan', { artistId: 0 });
  assert.equal(rescanProbe.status, 400, '保留 POST /api/crawl/rescan（非法参数返回 400 而非 404）');
});
