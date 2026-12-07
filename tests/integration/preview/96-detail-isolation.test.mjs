// seq 96（G-CAND-102）：当前与离开未完详情完全独立于普通每口 3 槽；仍只从最多 8 个
// 合法授权口选择，且不把「不占 3 槽」解释为无限并发。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetailChannel } from '../../../src/server/preview/detail-channel.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { FULL, coolDown, qualifyAll } from '../../unit/platform/port-pool-helpers.js';
import { detailPool } from '../../unit/preview/_detail-helpers.js';

test('96 详情通道只占 Ajax 准入槽，不占普通图片 3 槽', async () => {
  const pool = detailPool();
  const channel = createDetailChannel({ pool });
  const result = await channel.run({}, async (egress, port) => {
    pool.record(port);
    return { ok: true, body: Buffer.from([1]) };
  });
  assert.equal(result.ok, true);
  assert.deepEqual(pool.tries, [7911]);
  assert.deepEqual(pool.acquired.map((task) => [task.kind, task.category, task.tier]), [
    ['ajax', 'detail', 'preview'],
  ]);
});

test('96 端口清单仍以 8 个候选为上限，且只含合格/未冷却/账号匹配口', async () => {
  const pool = createPortPool();
  qualifyAll(pool);
  assert.equal(pool.detailPorts({ accountUid: 'u1' }).length, 8);
  assert.deepEqual(pool.detailPorts({ accountUid: 'u2' }), []);
  await coolDown(pool, 7911, 1000);
  assert.deepEqual(pool.detailPorts({ accountUid: 'u1' }).map((row) => row.port), [7912, 7913, 7914, 7915, 7916, 7917, 7918]);
  assert.equal(pool.setQualification(7912, { ...FULL, cookieAccountUid: 'u2' }).qualified, true);
  assert.equal(pool.detailPorts({ accountUid: 'u1' }).some((row) => row.port === 7912), false);
});
