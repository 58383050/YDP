// seq 90 / G-CAND-96：启动核验失败落下的 pending 事实必须被下一次启动的恢复链消费，
// 恢复后继续核验并登记恢复事实，而不是只写不读。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loginAndWait, setup } from './_refresh-helpers.js';

test('90 启动轮消费 refresh_check_pending 并继续核验该账号', async (t) => {
  const { login, facts, journal, refresh } = await setup(t, {
    illustIds: [1],
    managedUids: ['777'],
  });
  await loginAndWait(login);
  journal.append({
    type: 'refresh_check_pending',
    platform: 'P',
    accountUid: '777',
    reason: 'http_429',
  });

  const round = refresh.startRound();
  const summary = await round.done;

  const resumed = facts
    .map((fact) => fact.detail)
    .filter((detail) => detail.type === 'refresh_recovery_resumed');
  assert.equal(resumed.length, 1);
  assert.deepEqual(resumed[0].accountUids, ['777']);
  assert.deepEqual(summary.completed.map((row) => row.accountUid), ['777']);

  const recovered = journal.read().filter((fact) => fact.type === 'refresh_check_recovered');
  assert.deepEqual(recovered.map((fact) => fact.accountUid), ['777']);
});
