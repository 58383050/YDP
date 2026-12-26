import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { WINDOW_MS } from '../../../src/server/crawl/port-observer-query.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

// 第6阶段实机 T15：Y 口 57 个请求排队、端口卡片 idle、5 分钟零发起。
// 生产观测只能看到 queued>0 与 idle 同时出现；本用例不伪造网络，使用真实 site-ports
// 授槽/排队、真实 port_observer 聚合，唯一的测试替身是“请求在发出前持有槽位且不写观测行”。
// 这正好覆盖上游 admission/取数在请求真正起发前卡住时的状态语义：已有排队工作不得仍报 idle。
test('phase6 upstream: a Y port with 57 queued jobs and a held grant must not be reported idle', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 5000 });
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  createPriorityResolver(db).registerGalleryBoorus();
  const repository = createCrawlRepository(db);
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
  const observer = createPortObserver({
    repository,
    pool,
    sitePorts: ports,
    candidates: [7911],
    runStart: 5000,
    clock: () => Date.now(),
  });

  // 本运行首条真实结论行已在 5 分钟窗口之前，证明窗口覆盖成立；窗口内仍为零请求。
  observer.record({
    port: 8377,
    ts: 5000,
    kind: 'request',
    outcome: 'ok',
    detail: { kind: 'ajax', category: 'catalog', source: 'Y' },
  });

  const held = Promise.withResolvers();
  const first = ports.run('Y', () => held.promise, { category: 'catalog', tier: 'background' });
  await turn();
  const queued = Array.from({ length: 57 }, () => ports.run('Y', () => ({ ok: true, status: 200 }), {
    category: 'catalog',
    tier: 'background',
  }));
  await turn();

  const view = observer.portsView({ now: 5000 + WINDOW_MS + 1000 })
    .other.find(row => row.port === 8377);
  assert.ok(view, 'the Y port must be present in the other-source group');
  assert.equal(view.queued, 57, 'the 57 waiting jobs are real queued work');
  assert.equal(view.window.covered, true, 'the zero-request window is covered by the earlier conclusion');
  assert.equal(view.window.ok, 0, 'the earlier conclusion is outside the 5-minute window');
  assert.notEqual(
    view.status,
    'idle',
    'a port holding a grant with 57 queued jobs cannot claim to be idle',
  );

  held.resolve({ ok: true, status: 200 });
  for (let index = 0; index < 57; index += 1) {
    context.mock.timers.tick(800);
    await turn();
  }
  await Promise.all([first, ...queued]);
});
