// port-pool 单元用例共用夹具（自 port-pool.test.js 拆出）：同一事实一处表示，
// eligibility / switch / slots / dispatch 四个用例文件共用，不各抄一份。
import assert from 'node:assert/strict';
import { LIMITS } from '../../../src/server/platform/limits.js';

export function fakeClock(start = 1_000_000) {
  const clock = { t: start };
  clock.now = () => clock.t;
  clock.advance = (ms) => {
    clock.t += ms;
  };
  return clock;
}

export const FULL = {
  listener: true,
  cookieAccountUid: 'u1',
  resourceAccess: true,
  exitHealth: true,
  isolation: true,
  // 239/E12：节点身份已核验且与他口互异（第七项资格；缺证据即不合格并暂停）。
  nodeIsolation: true,
  cooldownClear: true,
};

export function qualifyAll(pool, { from = 0, cookie = 'u1', evidence } = {}) {
  for (const p of LIMITS.PORT_CANDIDATES.slice(from)) {
    assert.equal(pool.setQualification(p, evidence ?? { ...FULL, cookieAccountUid: cookie }).qualified, true);
  }
}

export const image = (over = {}) => ({ kind: 'image', category: 'cover', tier: 'background', accountUid: 'u1', batchCount: 0, ...over });
export const ajax = (over = {}) => ({ kind: 'ajax', category: 'catalog', tier: 'background', accountUid: 'u1', batchCount: 0, ...over });

export async function granted(handle) {
  const g = await handle.wait;
  return g;
}
