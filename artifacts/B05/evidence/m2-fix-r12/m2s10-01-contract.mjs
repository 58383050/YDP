// M2S10-01 判据：成功快照的提交端不再为不存在的缺字段输入造回退。
// 运行：node D:/tmp/m2s10-01-contract.mjs（仓根）。
// 三项检查各自记录结果后统一判定，便于一次跑出全部事实：
//   ① 提交端不得存在 `payload.items ?? …`／`payload.pageCount ?? …` 修补表达式
//   ② 公开 setter 原样直传（合成坏值不被修成 null/0/1）
//   ③ 真实空集合的 pageCount 仍为 1（证伪「空集合需要补 0」）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const local = (p) => import(pathToFileURL(path.join(root, p)).href);
const log = (k, v) => console.log(k + '=' + JSON.stringify(v));
const { startWaterfallEnv, seedWaterfall } = await local('tests/e2e/fixtures/waterfall-env.js');

const call = async (env, method, p, body) => {
  const r = await fetch(env.baseUrl + p, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, payload: await r.json() };
};

const checks = [];
const check = (name, detail, ok) => {
  checks.push({ name, detail, ok });
  log('CHECK_' + name, { ...detail, ok });
};

const env = await startWaterfallEnv();
try {
  const empty = await call(env, 'GET', '/api/waterfall');
  await seedWaterfall(env, { count: 45 });
  const head = await call(env, 'GET', '/api/waterfall');
  const refresh = await call(env, 'POST', '/api/waterfall/refresh', { viewId: head.payload.viewId });
  const page = await call(
    env,
    'GET',
    '/api/waterfall/page?' + new URLSearchParams({ viewId: refresh.payload.viewId, version: refresh.payload.version, page: 2 }),
  );
  const observations = [];
  for (const [name, r] of [['empty', empty], ['initial', head], ['refresh', refresh], ['page', page]]) {
    const p = r.payload;
    assert.equal(r.status, 200);
    assert.ok(Array.isArray(p.items));
    assert.ok(Number.isInteger(p.pageCount) && p.pageCount >= 1);
    assert.ok(Number.isInteger(p.version) && p.version >= 1);
    assert.ok(Number.isInteger(p.page) && p.page >= 1);
    assert.equal(typeof p.viewId, 'string');
    observations.push({ name, status: r.status, items: p.items.length, pageCount: p.pageCount, viewId: p.viewId, version: p.version, page: p.page });
  }
  log('REAL_SNAPSHOT_CONTRACT', observations);

  // ③ 真实空集合：items=0、pageCount=1，无需任何兜底
  check('EMPTY_SET_CONTRACT', { items: observations[0].items, pageCount: observations[0].pageCount }, observations[0].items === 0 && observations[0].pageCount === 1);

  // ① 提交端源码不得存在修补表达式
  const source = fs.readFileSync('src/web/waterfall/WaterfallPage.vue', 'utf8');
  const repairs = [...source.matchAll(/payload\.(items|pageCount) \?\? [^;]+/g)].map((m) => m[0]);
  check('PAYLOAD_REPAIR_EXPRESSIONS', { hits: repairs }, repairs.length === 0);

  // ② 公开 setter 原样直传
  const { getWaterfallUi, setWaterfallView } = await local('src/web/shell/store.js');
  const legal = refresh.payload;
  setWaterfallView({ viewId: legal.viewId, version: legal.version, page: legal.page });
  const stored = { viewId: getWaterfallUi().viewId, version: getWaterfallUi().version, page: getWaterfallUi().page };
  check('SETTER_LEGAL', stored, JSON.stringify(stored) === JSON.stringify({ viewId: legal.viewId, version: legal.version, page: legal.page }));

  setWaterfallView({ viewId: undefined, version: 'bad', page: 0 });
  const passed = [getWaterfallUi().viewId, getWaterfallUi().version, getWaterfallUi().page];
  check(
    'SETTER_SYNTHETIC_INVALID_PASSTHROUGH',
    { viewId: String(passed[0]), version: passed[1], page: passed[2] },
    passed[0] === undefined && passed[1] === 'bad' && passed[2] === 0,
  );
} finally {
  await env.close();
}
const failed = checks.filter((c) => !c.ok);
log('CHECKS', checks.map((c) => ({ name: c.name, ok: c.ok })));
assert.deepEqual(failed.map((c) => c.name), []);
console.log('M2S10_01_CONTRACT: PASS');
