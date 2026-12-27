import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

// 第6阶段实机异常对照：生产快照出现 Y 口 57 个排队、状态 idle、5 分钟零发起。
// 这里不伪造网络，只用同一 site-ports 入口、同一 Y 口 800ms 口窗和 57 个真实
// catalog 形态请求，验证“站点口队列本身是否能排空”。若本用例绿，生产零发起
// 应继续查请求入队前的 admission/抓取取数或主线程阻塞，不得把它归因成口窗算法。
function siteHarness(context) {
  const db = openDatabase(':memory:');
  migrate(db);
  createPriorityResolver(db).registerGalleryBoorus();
  context.after(() => db.close());
  const lanes = new Map();
  const pool = createPortPool({ owner: ip => ports.owner(ip) });
  const ports = createSitePorts({
    db,
    credentials: () => ({}),
    wake() {},
    qualify: async () => {},
    pool,
    launch: async lane => lanes.set(lane.port, lane),
  });
  return { lanes, ports };
}

test('phase6 live Y 口 57 个 catalog 请求在同口口窗内可排空（绿态对照）', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const { ports } = siteHarness(context);
  const starts = [];
  const jobs = Array.from({ length: 57 }, () => ports.run('Y', route => {
    starts.push([route.port, Date.now()]);
    return { ok: true, status: 200 };
  }, { category: 'catalog', tier: 'background' }));

  await turn();
  assert.equal(starts.length, 1, '首个 Y catalog 请求应立即可发起');
  for (let index = 1; index < 57; index += 1) {
    context.mock.timers.tick(800);
    await turn();
  }
  await Promise.all(jobs);

  assert.equal(starts.length, 57, '57 个请求都应从同一个 Y 口排空');
  assert.deepEqual(
    starts.map(([, at]) => at),
    Array.from({ length: 57 }, (_, index) => 10000 + index * 800),
    'Y 同口请求必须按 800ms 口窗逐条起发，不得零发起或丢队列',
  );
  assert.deepEqual(new Set(starts.map(([port]) => port)), new Set([8377]));
});
