import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createSitePorts } from '../../../src/server/platform/site-ports.js';
import { schedulePixivAjax, nextAjaxStart } from '../../../src/server/platform/pixiv-ajax.js';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { FULL, fakeClock, fillAjaxSlots } from '../../unit/platform/port-pool-helpers.js';
import { deferred } from '../../unit/preview/_detail-helpers.js';

test('95 全忙后第二口先空闲，详情从第二口获授', async () => {
  const clock = fakeClock();
  const pool = createPortPool({ now: clock.now });
  for (const port of [7911, 7912]) pool.setQualification(port, FULL);
  const held = await fillAjaxSlots(pool, clock, 2);
  const started = [];
  const detail = createDetailChannel({ pool }).run({ accountUid: 'u1' }, async (_, port) => {
    started.push(port);
    return { ok: true };
  });
  pool.setQualification(7911, {});
  clock.advance(1600);
  held[1].release();
  await Promise.resolve();
  for (const grant of held) grant.release();
  assert.equal((await detail).port, 7912);
  assert.deepEqual(started, [7912]);
});

const order = ['detail', 'prefetch', 'preview', 'download', 'background'];
test('95 Pixiv /ajax 出口起始间隔到点按优先级放行，同档 FIFO', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const seen = [];
  const submit = tier => schedulePixivAjax('https://www.pixiv.net/ajax/illust/1/pages',
    { kind: 'direct', tier }, () => seen.push(tier));
  const jobs = ['background', ...order.toReversed()].map(submit);
  assert.deepEqual(seen, ['background']);
  for (let i = 0; i < jobs.length; i++) t.mock.timers.tick(nextAjaxStart(0));
  await Promise.all(jobs);
  assert.deepEqual(seen, ['background', ...order]);
});

test('95 非 P 站满槽后按五档放行，等待数随授槽归零', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const site = createSitePorts({ db });
  const [port] = site.list('G');
  const gates = [deferred()];
  const held = gates.map(gate => site.run('G', () => gate.promise));
  const seen = [];
  const jobs = order.toReversed().map(tier => site.run('G', () => seen.push(tier), { tier }));
  assert.equal(site.queued('G', port), jobs.length);
  gates[0].resolve();
  await Promise.all(jobs);
  assert.deepEqual(seen, order);
  assert.equal(site.queued('G', port), 0);
  for (const gate of gates) gate.resolve();
  await Promise.all(held);
});

test('95 错误同步抛出后同一排队任务只授槽一次', async t => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const site = createSitePorts({ db });
  const gate = deferred();
  const held = Array.from({ length: 3 }, () => site.run('G', () => gate.promise));
  const failed = site.run('G', () => { throw Error('failed'); });
  let calls = 0;
  const next = site.run('G', () => {
    calls++;
    throw Error('second');
  });
  gate.resolve();
  await assert.rejects(failed, /failed/);
  await assert.rejects(next, /second/);
  await Promise.all(held);
  assert.equal(calls, 1);
});
