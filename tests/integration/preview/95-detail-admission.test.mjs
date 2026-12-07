// seq 92/93/95–99 / G-CAND-98/101/102：独立详情仍须经同一 Ajax 槽准入、使用已验端口 Cookie，
// 429 只登记冷却；不得用普通会话 Cookie 或绕过槽位。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createHdFetcher } from '../../../src/server/preview/hd.js';
import { FULL, ajax, granted } from '../../unit/platform/port-pool-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 10));

function qualifiedPool() {
  const pool = createPortPool();
  pool.setQualification(7911, { ...FULL, cookieAccountUid: 'u1', cookies: 'fixture-port-cookie' });
  return pool;
}

test('95 详情请求占用 Ajax 槽，槽满时不派发；释放后使用已验端口 Cookie', async () => {
  const pool = qualifiedPool();
  const held = [];
  for (let i = 0; i < 3; i += 1) held.push(await granted(pool.acquire(ajax())));

  const channel = createDetailChannel({ pool });
  let calls = 0;
  const run = channel.run({ accountUid: 'u1' }, async (_egress, _port, cookies) => {
    calls += 1;
    return { ok: true, cookies };
  });
  await tick();
  assert.equal(calls, 0, '第四个 Ajax 不得在槽满时派发');

  held[0].release();
  const result = await run;
  assert.equal(result.ok, true);
  assert.equal(result.result.cookies, 'fixture-port-cookie', '使用已验端口 Cookie，不读全局会话');
  held[1].release();
  held[2].release();
});

test('95 详情 429 登记 GM-196 冷却并停止', async () => {
  const pool = qualifiedPool();
  const channel = createDetailChannel({ pool });
  const result = await channel.run({ accountUid: 'u1' }, async () => ({
    ok: false, outcome: 'http_429', retryAfter: '30',
  }));
  assert.equal(result.outcome, 'http_429');
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), []);
});

test('95 详情取图把已验 Cookie 与 429 Retry-After 传到缓存/通道边界', async () => {
  const pool = qualifiedPool();
  const channel = createDetailChannel({ pool });
  const cookiesSeen = [];
  const hd = createHdFetcher({
    factsOf: () => ({
      workId: 1, pageKey: 'p0', relPath: null,
      versions: [{ source: 'P', sourcePid: '1', status: 'ok' }],
    }),
    priority: { pick: () => 'P' },
    clients: () => ({
      fetchIllustPages: async (_pid, options) => {
        cookiesSeen.push(options.cookies);
        return { ok: false, outcome: 'http_429', retryAfter: '30' };
      },
    }),
    session: () => ({ cookies: 'global-session-cookie', accountUid: 'u1' }),
    readBytes: () => Buffer.alloc(0),
    detailChannel: channel,
  });
  const result = await hd.fetchPreview({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  assert.equal(result.ok, false);
  assert.equal(result.outcome, 'http_429');
  assert.equal(result.retryAfter, '30');
  assert.deepEqual(cookiesSeen, ['fixture-port-cookie']);
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }), []);
});
