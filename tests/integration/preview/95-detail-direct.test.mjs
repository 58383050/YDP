// seq 95（G-CAND-101）：当前打开的高清详情最高优先、不排普通业务队列；端口可用尽全部 8 个
// 合格口（不受普通 4 备口限制）；429/非线路故障不借换口绕过。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createDetailQueue } from '../../../src/server/preview/detail-queue.js';
import { controlledFetch, detailPool, expectPending } from '../../unit/preview/_detail-helpers.js';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('95 当前详情直通：普通池不参与，当前等待项先于离开队列启动', async () => {
  const src = controlledFetch();
  const queue = createDetailQueue({ fetchDetail: src.fetchDetail });
  const a = queue.open({ workId: 1, pageKey: 'p0', scope: 'P:u1' });
  const b = queue.open({ workId: 2, pageKey: 'p0', scope: 'P:u1' });
  // 离开的 3 进入后台队列；随后打开的 4 是当前详情，槽位释放时必须先于 3 启动。
  const c = queue.open({ workId: 3, pageKey: 'p0', scope: 'P:u1' });
  queue.leave({ workId: 3, pageKey: 'p0', scope: 'P:u1' });
  const d = queue.open({ workId: 4, pageKey: 'p0', scope: 'P:u1' });
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2], '受控并行预算内两路先启动');
  await expectPending(c);
  await expectPending(d);
  src.calls[0].resolve({ ok: true, body: Buffer.from([1]) });
  await a;
  await tick();
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2, 4], '当前详情 4 先于后台队列中的 3');
  src.calls[1].resolve({ ok: true, body: Buffer.from([2]) });
  await b;
  await tick();
  assert.deepEqual(src.calls.map((call) => call.workId), [1, 2, 4, 3], '后台队列随后启动');
  src.calls[2].resolve({ ok: true, body: Buffer.from([4]) });
  src.calls[3].resolve({ ok: true, body: Buffer.from([3]) });
  await Promise.all([d, c]);
});

test('95 详情通道可用尽全部 8 个合格口，不受普通 4 备口上限', async () => {
  const pool = detailPool();
  const channel = createDetailChannel({ pool });
  const result = await channel.run({ accountUid: 'u1' }, async (egress, port) => {
    pool.record(port);
    if (port !== 7917) return { ok: false, outcome: 'connection' };
    return { ok: true, body: Buffer.from([7]) };
  });
  assert.equal(result.ok, true);
  assert.equal(result.port, 7917);
  assert.deepEqual(pool.tries, [7911, 7912, 7913, 7914, 7915, 7916, 7917]);
});

test('95 429 登记冷却并停止；403 等非线路故障同样不换口', async () => {
  const pool = detailPool();
  const channel = createDetailChannel({ pool });
  const limited = await channel.run({}, async () => ({ ok: false, outcome: 'http_429', retryAfter: '2' }));
  assert.equal(limited.outcome, 'http_429');
  assert.equal(limited.tried.length, 1);
  assert.deepEqual(pool.cooled, [{ port: 7911, ms: 2000 }]);

  const forbidden = await channel.run({}, async () => ({ ok: false, outcome: 'http_403' }));
  assert.equal(forbidden.outcome, 'http_403');
  assert.equal(forbidden.tried.length, 1, '403 不得靠换口绕过');
});
