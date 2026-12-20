// 第6阶段性能基线（B03）：站点调度与限流的可复现基准用例。
// 覆盖裁决 16 之外的调度主线：G 每口独立 300 ms 口窗、R34 全站共享 1000 ms 起始时钟、
// 多口不互阻、共口各自限流；封面/预览/详情/下载优先级与 visible>imminent>rest 由
// tests/unit/platform/port-pool-dispatch.test.js、tests/integration/cover/746-*.test.js、
// tests/integration/preview/95-*.test.mjs 已验证，本文件不重复同一事实。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { requestInterval } from '../../../src/server/platform/request-interval.js';

function setup(context) {
  const db = openDatabase(':memory:');
  migrate(db);
  createPriorityResolver(db).registerGalleryBoorus();
  context.after(() => db.close());
  const lanes = new Map();
  const pool = createPortPool({ owner: ip => ports.owner(ip) });
  const ports = createSitePorts({ db, pool, wake() {}, launch: async lane => lanes.set(lane.port, lane) });
  return { lanes, ports, pool };
}

function readyPort(ports, lanes, source, port, ip) {
  if (!ports.list(source).includes(port)) ports.add({ source, port });
  lanes.get(port)?.ready(ip);
}

test('phase6 R34 全站共享起始时钟，空闲第二口不得绕过 1000 ms', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 5000 });
  const { ports, lanes } = setup(context);
  readyPort(ports, lanes, 'R34', 7897, '9.9.9.9');
  readyPort(ports, lanes, 'R34', 8000, '9.9.9.8');
  const hold = Promise.withResolvers();
  const started = [];
  const first = ports.run('R34', () => hold.promise, { tier: 'background' });
  const second = ports.run('R34', route => {
    started.push([route.port, Date.now()]);
    return { status: 200 };
  }, { tier: 'background' });
  context.mock.timers.tick(999);
  await Promise.resolve();
  assert.deepEqual(started, [], '第二口在同站全局时钟未满前不得起发');
  context.mock.timers.tick(1);
  await Promise.resolve();
  assert.deepEqual(started, [[8000, 6000]], '满 1000 ms 后第二口才起发，且复用空闲口');
  hold.resolve({ status: 200 });
  await Promise.all([first, second]);
});

test('phase6 G 每口独立 300 ms 口窗，两 G 口同批同时起发', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 5000 });
  const { ports, lanes } = setup(context);
  readyPort(ports, lanes, 'G', 7897, '9.9.9.9');
  readyPort(ports, lanes, 'G', 8001, '9.9.9.8');
  const started = [];
  const jobs = Array.from({ length: 2 }, () => ports.run('G', route => {
    started.push([route.port, Date.now()]);
    return { status: 200 };
  }, { tier: 'background' }));
  await Promise.all(jobs);
  assert.deepEqual(started.map(([port]) => port), [7897, 8001], '同批两口各自独立口窗，不得串行');
  assert.deepEqual(started.map(([, at]) => at), [5000, 5000]);
});

test('phase6 G 与 R34 共口不互阻，各自维持自身间隔与吞吐', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10000 });
  const { ports, lanes } = setup(context);
  readyPort(ports, lanes, 'G', 7897, '9.9.9.9');
  readyPort(ports, lanes, 'G', 8001, '9.9.9.8');
  readyPort(ports, lanes, 'R34', 7897, '9.9.9.9');
  const gStarts = [];
  const rStarts = [];
  const gJobs = Array.from({ length: 12 }, () => ports.run('G', route => {
    gStarts.push([route.port, Date.now()]);
    return { status: 200 };
  }, { tier: 'background' }));
  const rJobs = Array.from({ length: 3 }, () => ports.run('R34', route => {
    rStarts.push([route.port, Date.now()]);
    return { status: 200 };
  }, { tier: 'background' }));
  for (let step = 0; step < 10; step += 1) {
    context.mock.timers.tick(100);
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(rStarts.length, 2, 'R34 全站合计每 1000 ms 一条');
  assert.ok(gStarts.length >= 8, 'R34 不得拖慢 G：1000 ms 内两 G 口至少 8 条');
  const gByPort = Map.groupBy(gStarts, ([port]) => port);
  for (const [, entries] of gByPort) {
    for (let index = 1; index < entries.length; index += 1) {
      assert.ok(entries[index][1] - entries[index - 1][1] >= requestInterval('G') - 1, 'G 同口间隔不得低于 300 ms');
    }
  }
  const rTimes = rStarts.map(([, at]) => at);
  assert.ok(rTimes[1] - rTimes[0] >= requestInterval('R34') - 1, 'R34 相邻起发不得低于 1000 ms');
  for (let step = 0; step < 20 && (gStarts.length < 12 || rStarts.length < 3); step += 1) {
    context.mock.timers.tick(100);
    await new Promise(resolve => setImmediate(resolve));
  }
  await Promise.all([...gJobs, ...rJobs]);
  assert.equal(gStarts.length, 12);
  assert.equal(rStarts.length, 3);
});