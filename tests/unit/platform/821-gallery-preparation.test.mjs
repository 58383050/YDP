import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequestClock } from '../../../src/server/platform/request-clock.js';
import { requestClock } from '../../../src/server/platform/request-lanes.js';
import { extractGallery } from '../../../src/server/platform/gallery-process.js';
import { createRule34Requests } from '../../../src/server/platform/rule34-requests.js';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';

test('821 sharing a background lookup promotes its queued send to detail', async () => {
  let observed;
  const pending = Promise.withResolvers();
  const catalog = createGalleryCatalog(async function* (query, route) {
    observed = route;
    await pending.promise;
  }, 'Y', 'https://yande.re');
  const first = catalog('id:51', { kind:'direct', tier:'background' });
  const second = catalog('id:51', { kind:'direct', tier:'detail' });
  assert.equal(first, second);
  assert.equal(observed.tier, 'detail');
  pending.resolve();
  await first;
});

test('821 real send queue respects promoted detail and same-tier FIFO', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100 });
  const clock = createRequestClock(800);
  await clock.worker().permit();
  const route = { tier: 'background' };
  const order = [];
  const jobs = [{ tier: 'background' }, { tier: 'preview' }, route, { tier: 'detail' }]
    .map((options, index) => clock.worker(options).permit().then(() => order.push(index)));
  route.tier = 'detail';
  for (let index = 0; index < jobs.length; index++) context.mock.timers.tick(800);
  await Promise.all(jobs);
  assert.deepEqual(order, [2, 3, 1, 0]);
});

test('821 expired R34 lookup stops waiting without taking ownership from another worker', async () => {
  const requests = createRule34Requests();
  const owner = requests.worker();
  const waiter = requests.worker();
  assert.equal(await owner.lookup('shared'), null);
  const result = waiter.lookup('shared').catch(error => error.outcome);
  waiter.close();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(await Promise.race([result, Promise.resolve('pending')]), 'timeout');
  owner.close();
  assert.equal(await requests.worker().lookup('shared'), null);
});

test('821 a continuous send backlog still admits catalog preparation in order', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100 });
  const clock = createRequestClock(1000);
  await clock.worker().permit();
  const events = [];
  const sends = [1, 2, 3].map(index => clock.worker().permit().then(() => events.push(index)));
  const starts = ['one', 'two'].map(name => clock.worker().prepare().then(() => events.push(name)));
  context.mock.timers.tick(1000);
  await Promise.resolve();
  assert.deepEqual(events, [1, 'one']);
  context.mock.timers.tick(1000);
  await Promise.resolve();
  assert.deepEqual(events, [1, 'one', 2, 'two']);
  context.mock.timers.tick(1000);
  await Promise.all([...starts, ...sends]);
});

test('821 catalog idle deadline includes preparation before Python lease', async context => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100 });
  const query = { platform: 'R34', url: 'https://example.invalid/' };
  const clock = requestClock(query);
  await clock.worker().permit();
  const sends = Array.from({ length: 423 }, () => clock.worker().permit());
  const jobs = Array.from({ length: 422 }, () => clock.worker());
  const starts = jobs.map(job => job.prepare().catch(error => error.outcome));
  const attempt = extractGallery(query).next().catch(error => error.outcome);
  for (let second = 0; second < 420; second++) context.mock.timers.tick(1000);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(await Promise.race([attempt, Promise.resolve('pending')]), 'timeout');
  for (const job of jobs) job.close();
  for (let second = 0; second < 3; second++) context.mock.timers.tick(1000);
  await Promise.all([...starts, ...sends]);
});
