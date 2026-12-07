// seq 92/93/95–99（F-04）：429 冷却必须先于同口下一槽仲裁生效；已在排队的消费者
// 不得在冷却登记前拿到该口。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { FULL, ajax, granted } from '../../unit/platform/port-pool-helpers.js';
import { deferred } from '../../unit/preview/_detail-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

function qualifiedPool() {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'fixture-port-cookie' });
  return pool;
}

test('95 详情 429 冷却登记前不得放行同口已排队的消费者', async () => {
  const pool = qualifiedPool();
  const held = [await granted(pool.acquire(ajax())), await granted(pool.acquire(ajax()))];

  const channel = createDetailChannel({ pool });
  const gate = deferred();
  const detail = channel.run({ accountUid: 'u1' }, () => gate.promise);
  await tick(); // 详情占第三槽并停在传输内

  const queued = pool.acquire(ajax());
  let queuedGranted = false;
  queued.wait.then(() => {
    queuedGranted = true;
  }, () => {});

  gate.resolve({ ok: false, outcome: 'http_429', retryAfter: '30' });
  const result = await detail;
  await tick();

  assert.equal(result.outcome, 'http_429');
  assert.equal(queuedGranted, false, '冷却生效前不得把该口授给已排队消费者');
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), []);

  queued.cancel();
  held[0].release();
  held[1].release();
});
