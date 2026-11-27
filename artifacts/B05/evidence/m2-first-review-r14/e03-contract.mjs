// r14 E03：隔离真服务，实测空集合／首屏／刷新／分页四条成功契约
import { startWaterfallEnv } from 'file:///D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/waterfall-env.js';

const env = await startWaterfallEnv();
const call = async (method, url, body) => {
  const res = await fetch(env.baseUrl + url, body === undefined ? { method } : {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
};
const shape = (r) => ({
  name: r.name,
  status: r.status,
  items: r.json.items.length,
  pageCount: r.json.pageCount,
  viewId: r.json.viewId,
  version: r.json.version,
  page: r.json.page,
  types: {
    items: Array.isArray(r.json.items) ? 'array' : typeof r.json.items,
    pageCount: typeof r.json.pageCount,
    viewId: typeof r.json.viewId,
    version: typeof r.json.version,
    page: typeof r.json.page,
    pageCountKnown: typeof r.json.pageCountKnown,
  },
  keys: Object.keys(r.json).sort(),
});

const rows = [];
try {
  // 1) 空集合（0 已发布）
  const empty = await call('GET', '/api/waterfall');
  rows.push(shape({ ...empty, name: 'empty' }));

  // 2) 45 件已发布 → 首屏 40 件 / 2 页
  const a = env.seed.artist({});
  const round = env.seed.round();
  for (let i = 1; i <= 45; i += 1) {
    const w = env.seed.work({ source: 'Y', sourcePid: String(i), postedAt: i * 10, tags: ['t'] });
    env.seed.release({ roundId: round.id, artistId: a, source: 'Y', workId: w });
  }
  const initial = await call('GET', '/api/waterfall');
  rows.push(shape({ ...initial, name: 'initial' }));

  // 3) 刷新（同一文档，version+1）
  const refresh = await call('POST', '/api/waterfall/refresh', { viewId: initial.json.viewId, strict: null });
  rows.push(shape({ ...refresh, name: 'refresh' }));

  // 4) 分页第 2 页（5 件）
  const page2 = await call('GET', `/api/waterfall/page?viewId=${encodeURIComponent(refresh.json.viewId)}&version=${refresh.json.version}&page=2`);
  rows.push(shape({ ...page2, name: 'page' }));
} finally {
  await env.close();
}

console.log('E03_REAL_SNAPSHOT_CONTRACT=' + JSON.stringify(rows.map((r) => ({
  name: r.name, status: r.status, items: r.items, pageCount: r.pageCount,
  viewId: r.viewId, version: r.version, page: r.page,
}))));
console.log('E03_TYPES=' + JSON.stringify(rows.map((r) => ({ name: r.name, ...r.types }))));
console.log('E03_KEYS=' + JSON.stringify(rows[1].keys));

const expect = [
  { name: 'empty', status: 200, items: 0, pageCount: 1, version: 1, page: 1 },
  { name: 'initial', status: 200, items: 40, pageCount: 2, version: 1, page: 1 },
  { name: 'refresh', status: 200, items: 40, pageCount: 2, version: 2, page: 1 },
  { name: 'page', status: 200, items: 5, pageCount: 2, version: 2, page: 2 },
];
let fails = 0;
for (let i = 0; i < expect.length; i += 1) {
  const e = expect[i];
  const a = rows[i];
  const diffs = [];
  for (const k of ['status', 'items', 'pageCount', 'version', 'page']) if (a[k] !== e[k]) diffs.push(`${k}:${a[k]}!=${e[k]}`);
  if (typeof a.viewId !== 'string' || !a.viewId.startsWith('wf-')) diffs.push('viewId not wf-string: ' + a.viewId);
  if (a.types.items !== 'array') diffs.push('items not array');
  if (a.types.pageCount !== 'number') diffs.push('pageCount not number');
  if (a.types.viewId !== 'string') diffs.push('viewId not string');
  if (a.types.version !== 'number') diffs.push('version not number');
  if (a.types.page !== 'number') diffs.push('page not number');
  console.log(`E03_CHECK_${e.name}=${diffs.length ? 'FAIL ' + diffs.join(';') : 'PASS'}`);
  if (diffs.length) fails += 1;
}
console.log(`E03_RESULT=${fails === 0 ? 'PASS' : 'FAIL/' + fails}`);
process.exit(fails === 0 ? 0 : 1);
