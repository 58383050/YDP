import test from 'node:test';
import assert from 'node:assert/strict';

import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { orderExistencePorts } from '../../../src/server/platform/port-existence.js';
import { coolDown } from '../platform/port-pool-helpers.js';

const evidence = (uid) => ({
  listener: true,
  cookieAccountUid: uid,
  resourceAccess: true,
  exitHealth: true,
  isolation: true,
  cooldownClear: true,
  nodeIsolation: true,
});

test('946 存在性口只取端口池中已登记且可用的原口与备用口', async () => {
  const pool = createPortPool({ now: () => 10000 });
  pool.setQualification(7912, evidence('account-1'));
  pool.setQualification(7913, evidence('account-1'));
  pool.setQualification(7914, evidence('account-2'));
  await coolDown(pool, 7913, 5000, { accountUid: 'account-1' });
  pool.setExitMapping(7914, 'shared-exit');

  assert.deepEqual(pool.existencePorts({ at: 10000 }), [7912, 7914]);
  assert.deepEqual(pool.existencePorts({ at: 16000 }), [7912, 7913, 7914]);
  assert.deepEqual(pool.existencePorts({ at: 16000, maxPorts: 2 }), [7912, 7913]);
  assert.deepEqual(createPortPool().existencePorts({ at: 10000 }), []);
});

test('946 同批成功事实只由 run 记录，并按账号过滤', async () => {
  const clock = () => 10000;
  const pool = createPortPool({ now: clock });
  pool.setQualification(7911, evidence('account-1'));
  pool.setQualification(7912, evidence('account-2'));

  assert.equal(pool.hasSuccessSince(9000, { accountUid: 'account-1' }), false);

  const result = await pool.run(
    { kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0, accountUid: 'account-1' },
    async () => ({ outcome: 'ok' }),
  );
  assert.equal(result.outcome, 'ok');
  assert.equal(pool.hasSuccessSince(9000, { accountUid: 'account-1' }), true);
  assert.equal(pool.hasSuccessSince(9000, { accountUid: 'account-2' }), false);
  assert.equal(pool.hasSuccessSince(10001, { accountUid: 'account-1' }), false);
  assert.equal(pool.hasSuccessSince(9000), true);
});

test('946 存在性口按账号过滤，不同账号不得混入同一次确认', () => {
  const pool = createPortPool({ now: () => 10000 });
  pool.setQualification(7911, evidence('account-1'));
  pool.setQualification(7912, evidence('account-2'));

  assert.deepEqual(pool.existencePorts({ accountUid: 'account-1' }), [7911]);
  assert.deepEqual(pool.existencePorts({ accountUid: 'account-2' }), [7912]);
  assert.deepEqual(pool.existencePorts(), [7911, 7912]);
});

test('946 存在性口排序：原口始终置首，已在列表内也不落到备用口之后', () => {
  // 初查实际获授 7912（7911 当时槽满）：复核必须先回 7912，不能被 7911 的 403 提前中止。
  assert.deepEqual(orderExistencePorts(7912, [7911, 7912]), [7912, 7911]);
  // 原口不在池列表（例如复核时池状态变化）同样置首。
  assert.deepEqual(orderExistencePorts(7913, [7911, 7912]), [7913, 7911, 7912]);
  // 无原口时保持池序；重复项去重；总数不超过上限。
  assert.deepEqual(orderExistencePorts(null, [7911, 7912]), [7911, 7912]);
  assert.deepEqual(orderExistencePorts(7911, [7911, 7911, 7912]), [7911, 7912]);
  assert.deepEqual(
    orderExistencePorts(7916, [7911, 7912, 7913, 7914, 7915, 7916]),
    [7916, 7911, 7912, 7913, 7914],
  );
});
