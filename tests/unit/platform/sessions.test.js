// M1 单元：会话存储真实现（seq 813 恢复事件、812 失效事实载体；方案卷一 §1.1 / §2.3 / 卷三 §7）。
// 契约：usableSession(platform) 唯一读取路径——无合法会话返回 null（B03 probe-verdict 零改动）；
// 失效→再激活＝恢复事件（813）交组合根注入的消费位；激活/失效由 accounts/login.js 驱动。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  usableSession,
  activateSession,
  invalidateSession,
  setRecoveryConsumer,
} from '../../../src/server/platform/sessions.js';

test('无会话时 usableSession 返回 null（B03 探活「不确定」分支照旧）', () => {
  assert.equal(usableSession('P'), null);
  assert.equal(usableSession('Y'), null);
});

test('激活后 usableSession 返回会话对象（cookies 供 http-get 认证头组装）', () => {
  const outcome = activateSession({
    platform: 'P',
    accountUid: '777',
    username: 'u',
    cookies: 'a=1',
    activatedAt: 5,
  });
  assert.equal(outcome, 'activated');
  const s = usableSession('P');
  assert.deepEqual(
    { ...s },
    { platform: 'P', accountUid: '777', username: 'u', cookies: 'a=1', activatedAt: 5 },
  );
});

test('813：失效→再激活触发恢复事件（消费位回调收到 platform）', () => {
  const events = [];
  setRecoveryConsumer((e) => events.push(e));
  activateSession({ platform: 'D', accountUid: 'd1', username: 'n', cookies: 'c=1', activatedAt: 1 });
  invalidateSession('D');
  assert.equal(usableSession('D'), null, '失效后会话清除（812 本地事实）');
  const outcome = activateSession({
    platform: 'D',
    accountUid: 'd1',
    username: 'n',
    cookies: 'c=2',
    activatedAt: 2,
  });
  assert.equal(outcome, 'recovered');
  assert.deepEqual(events, [{ type: 'session_recovered', platform: 'D' }]);
});

test('813：未失效的复登不触发恢复事件；失效未复登不触发', () => {
  const events = [];
  setRecoveryConsumer((e) => events.push(e));
  activateSession({ platform: 'P', accountUid: 'x', username: 'n', cookies: 'c=1', activatedAt: 1 });
  activateSession({ platform: 'P', accountUid: 'x', username: 'n', cookies: 'c=2', activatedAt: 2 });
  invalidateSession('P');
  assert.deepEqual(events, [], '只有「失效后恢复」才触发，常态复登与失效本身都不触发');
});

test('失效未知平台为幂等空操作（不制造 lapsed 假事实）', () => {
  const events = [];
  setRecoveryConsumer((e) => events.push(e));
  invalidateSession('T1'); // 从未激活过
  activateSession({ platform: 'T1', accountUid: 'n1', username: 'n', cookies: 'c=1', activatedAt: 1 });
  assert.deepEqual(events, []);
  assert.equal(usableSession('T1').accountUid, 'n1');
});
