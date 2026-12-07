// seq 92/93/95–99 / GM-196（CLOSING-29 F-04）：冷却截止值只有一个权威写入点；
// 后到的较短 Retry-After 不得缩短已生效冷却；冷却到期必须唤醒排队等待者。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import {
  FULL, ajax, fakeClock, granted, image, qualifyAll,
} from '../../unit/platform/port-pool-helpers.js';

function qualifiedPool(clock) {
  const pool = createPortPool({ now: clock.now });
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'fixture-port-cookie' });
  return pool;
}

test('1098 后到的较短 Retry-After 不得缩短已生效冷却', () => {
  const clock = fakeClock();
  const pool = qualifiedPool(clock);
  return (async () => {
    const held = [];
    for (let i = 0; i < 3; i += 1) held.push(await granted(pool.acquire(ajax())));
    held[0].release({ ok: false, outcome: 'http_429', retryAfter: '30' });
    clock.advance(5000);
    held[1].release({ ok: false, outcome: 'http_429', retryAfter: '1' });
    clock.advance(2000);
    assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), [], '首个仍生效的约束不得被覆盖');
    held[2].release({ ok: true });
  })();
});

test('1098 HTTP 日期 Retry-After 与秒数走同一冷却截止值', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clock = fakeClock(1_796_688_000_000); // 2026-12-08T00:00:00Z
  const pool = qualifiedPool(clock);
  const held = [];
  for (let i = 0; i < 3; i += 1) held.push(await granted(pool.acquire(ajax())));
  const queued = pool.acquire(ajax());
  let grantedPort = null;
  queued.wait.then((grant) => { grantedPort = grant.port; }, () => {});

  const verdict = held[0].release({
    ok: false,
    outcome: 'http_429',
    retryAfter: 'Tue, 08 Dec 2026 00:00:30 GMT',
  });
  assert.equal(verdict.retryAfterMs, 30000, 'HTTP 日期必须进入唯一冷却截止值');
  held[1].release({ ok: true });
  held[2].release({ ok: true });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, null, '冷却期内不得放行');

  clock.advance(29999);
  t.mock.timers.tick(29999);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, null, '冷却未满不得放行');

  clock.advance(1);
  t.mock.timers.tick(1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, 7911, '冷却到期由权威时钟唤醒仲裁');
  const grant = await queued.wait;
  grant.release();
});

test('1098 端口池不暴露仅测试调用的 markRateLimited', () => {
  const pool = createPortPool();
  assert.equal(Object.hasOwn(pool, 'markRateLimited'), false, '生产唯一入口是 settleGrant');
});

test('1098 冷却到期唤醒已排队等待者，无需新请求', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clock = fakeClock();
  const pool = qualifiedPool(clock);
  const held = [];
  for (let i = 0; i < 3; i += 1) held.push(await granted(pool.acquire(ajax())));

  const queued = pool.acquire(ajax());
  let grantedPort = null;
  queued.wait.then((grant) => {
    grantedPort = grant.port;
  }, () => {});

  held[0].release({ ok: false, outcome: 'http_429', retryAfter: '1' });
  held[1].release({ ok: true });
  held[2].release({ ok: true });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, null, '冷却期内不得放行');

  clock.advance(1001);
  t.mock.timers.tick(1001);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, 7911, '冷却到期由权威时钟唤醒仲裁');
  const grant = await queued.wait;
  grant.release();
});

test('1098 原口冷却闸门：gatePort 冷却到期前不向任何端口授槽', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clock = fakeClock(1_796_688_000_000);
  const pool = createPortPool({ now: clock.now });
  qualifyAll(pool);

  const held = await granted(pool.acquire(ajax(), { onlyPort: 7911 }));
  held.release({ ok: false, outcome: 'http_429', retryAfter: '60' });
  assert.equal(
    pool.detailPorts({ accountUid: 'u1' }).some(({ port }) => port === 7911),
    false,
    '原口仍在冷却',
  );

  const queued = pool.acquire(image(), { gatePort: 7911 });
  let grantedPort = null;
  queued.wait.then((grant) => {
    grantedPort = grant.port;
  }, () => {});
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, null, '原口冷却未到期前不得改授 7912');

  clock.advance(59_999);
  t.mock.timers.tick(59_999);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, null, '冷却未满不得放行');

  clock.advance(1);
  t.mock.timers.tick(1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(grantedPort, 7911, '冷却到期由同一权威时钟唤醒');
  const grant = await queued.wait;
  grant.release();
});
