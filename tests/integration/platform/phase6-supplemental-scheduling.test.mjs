// 第六阶段补充：同口异站冷却隔离，以及勾选画师封面请求与详情/预取的统一调度竞争。
// 只使用内存库、假定时器和可计数的适配器入口，不访问生产数据或外站。
import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createPreviewCache } from '../../../src/server/preview/cache.js';

function siteHarness(context) {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const lanes = new Map();
  const pool = createPortPool({ owner: ip => ports.owner(ip) });
  const ports = createSitePorts({
    db,
    pool,
    wake() {},
    launch: async lane => lanes.set(lane.port, lane),
  });
  return { lanes, ports };
}

test('phase6 同一物理口 G/R34 独立冷却，G 的 429 不阻塞异站 Y', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const { ports } = siteHarness(context);
  const started = [];
  const run = (source, result) => ports.run(source, route => {
    started.push([source, route.port, Date.now()]);
    return result;
  }, { tier: 'background' });

  const firstG = run('G', { outcome: 'http_429', retryAfter: '2' });
  const r34 = run('R34', { ok: true });
  const yJob = run('Y', { ok: true });
  await Promise.all([firstG, r34, yJob]);
  assert.deepEqual(started.map(([source]) => source), ['G', 'R34', 'Y']);
  assert.deepEqual(started.map(([, port]) => port), [7897, 7897, 8377]);
  assert.deepEqual(started.map(([, , at]) => at), [10000, 10000, 10000]);

  const secondG = run('G', { ok: true });
  context.mock.timers.tick(1999);
  await turn();
  assert.equal(started.length, 3, '同站冷却未结束时不得再次发起 G');
  context.mock.timers.tick(1);
  await turn();
  assert.deepEqual(started.at(-1), ['G', 7897, 12000]);
  await secondG;
});

test('phase6 详情/预取高于勾选封面，勾选画师封面先于未勾选封面', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const { ports } = siteHarness(context);
  const started = [];
  const siteRun = (source, request, options = {}) => ports.run(source, () => request(undefined), {
    tier: options.tierOf?.() ?? 'preview',
  });
  const cache = createPreviewCache({
    fetchPreview: () => siteRun('Y', () => {
      started.push('detail');
      return { ok: true, body: Buffer.from([1]) };
    }, { tierOf: () => 'detail' }),
    fetchPrefetch: () => siteRun('Y', () => {
      started.push('prefetch');
      return { ok: true, body: Buffer.from([1]) };
    }, { tierOf: () => 'prefetch' }),
    now: () => Date.now(),
  });

  const detail = cache.get({ workId: 90, pageKey: 'p0', scope: 'Y:u1' });
  cache.prefetch({ workId: 91, pageKey: 'p0', scope: 'Y:u1' });
  await turn();

  const generator = createCoverGenerator({
    listSelection: () => [1],
    cache: { has: () => false, read: async () => null, write() {}, purgeArtist() {} },
    factsOf: workId => ({
      workId,
      artistId: workId,
      versions: [{ source: 'Y', sourcePid: String(workId), status: 'available' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({
      async fetchPosts({ tags }) {
        started.push('cover-meta-' + tags);
        return { ok: true, works: [{ fileUrl: `https://example.invalid/${tags}.png` }] };
      },
    }),
    fetchRemote: async url => {
      started.push('cover-image-' + url);
      return { ok: false, status: 404, headers: {} };
    },
    runSite: (source, request, _phase, _port, options) => siteRun(source, request, options),
    concurrency: 10,
  });
  generator.schedule({ visible: [{ workId: 1 }, { workId: 2 }] });
  for (let step = 0; step < 30; step += 1) {
    context.mock.timers.tick(100);
    await turn();
  }
  await detail;

  assert.deepEqual(started.slice(0, 4), [
    'detail',
    'prefetch',
    'cover-meta-id:1',
    'cover-meta-id:2',
  ]);
  assert.equal(started.filter(value => value === 'cover-meta-id:1').length, 1);
  assert.equal(started.filter(value => value === 'cover-meta-id:2').length, 1);
});
