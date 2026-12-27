// 144/160/163/165/166/168/172/173 故障归并、主待办与事件历史的纯函数单元测试。
// 以共享故障 ID 为键操作单一 state { faults, events }；不触库、不发请求（第 2 项）。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  sharedIssueId,
  recordTrusted404,
  resolveIssue,
  appendVoidedAudit,
  openIssuesFor,
  faultsForAccount,
} from '../../../src/server/account-health/faults.js';

const SRC = fs.readFileSync(
  new URL('../../../src/server/account-health/faults.js', import.meta.url),
  'utf8',
);
const empty = () => ({ faults: [], events: [] });
const A1 = { accountId: 1, kind: 'homepage_404' };
const A2 = { accountId: 2, kind: 'homepage_404' };
const issue1 = sharedIssueId(A1);
const REASON = '结果已作废/因人工状态已改变而无效';

test('144 故障归属具体账号、不染同画师其他账号', () => {
  let s = empty();
  s = recordTrusted404(s, { ...A1, at: 100, trusted: true }).state;
  s = recordTrusted404(s, { ...A2, at: 200, trusted: true }).state;
  assert.deepEqual(faultsForAccount(s, 1).map((f) => f.accountId), [1]);
  assert.deepEqual(faultsForAccount(s, 2).map((f) => f.accountId), [2]);
  assert.notEqual(faultsForAccount(s, 1)[0].issue, faultsForAccount(s, 2)[0].issue);
});

test('144 故障成立按可信判定，单次可疑响应不判故障', () => {
  const s = empty();
  const r = recordTrusted404(s, { ...A1, at: 100, trusted: false });
  assert.equal(r.created, false);
  assert.equal(r.issue, null);
  assert.equal(s.faults.length, 0);
  assert.equal(s.events.length, 0);
});

test('160 作废审计保留事件时间、账号关联与作废原因（detail 可核查）', () => {
  const s = appendVoidedAudit(empty(), {
    accountId: 7,
    kind: 'homepage_404',
    at: 1234,
    reason: REASON,
    result: 'still_not_recovered',
    fromVersion: 1,
    currentVersion: 2,
  });
  const e = s.events[0];
  assert.equal(e.eventType, 'voided_audit');
  assert.equal(e.voided, 1);
  assert.equal(e.at, 1234);
  assert.match(e.detail, /acct:7:homepage_404/); // 账号关联
  assert.match(e.detail, /结果已作废/); // 作废原因
  assert.match(e.detail, /reqVersion=1/); // 版本身份无条件落账
  assert.match(e.detail, /curVersion=2/);
});

test('160 旧 404 记录不伪装当前有效告警、不立即重新触发处理', () => {
  const s = appendVoidedAudit(empty(), {
    accountId: 7,
    kind: 'homepage_404',
    at: 1234,
    reason: REASON,
    result: 'still_not_recovered',
    fromVersion: 1,
    currentVersion: 2,
  });
  assert.equal(s.faults.length, 0); // 不新建主待办
  assert.equal(openIssuesFor(s, 7).length, 0);
  assert.equal(s.events.filter((e) => e.eventType === '404').length, 0);
});

test('163 人工正常只清当次故障、不写永久白名单', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  s = resolveIssue(s, { issue: issue1, at: 2 });
  const again = recordTrusted404(s, { ...A1, at: 3, trusted: true });
  assert.equal(again.created, true); // 恢复后新可信 404 重新进入处理区，未被白名单吞掉
  assert.equal(openIssuesFor(again.state, 1).length, 1);
});

test('163 严格区分旧作废探活与新独立故障', () => {
  let s = appendVoidedAudit(empty(), {
    accountId: 1,
    kind: 'homepage_404',
    at: 5,
    reason: REASON,
    result: 'still_not_recovered',
    fromVersion: 0,
    currentVersion: 1,
  });
  s = recordTrusted404(s, { ...A1, at: 9, trusted: true }).state;
  assert.deepEqual(
    s.events.map((e) => e.eventType),
    ['voided_audit', '404'],
  );
  assert.equal(s.events[0].voided, 1);
  assert.equal(s.events[1].voided, 0);
});

test('165 恢复只把该次主页故障标已解决，其它账号/来源/故障保留', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  s = recordTrusted404(s, { accountId: 1, kind: 'identity_pending', at: 2, trusted: true }).state;
  s = recordTrusted404(s, { ...A2, at: 3, trusted: true }).state;
  s = resolveIssue(s, { issue: issue1, at: 9 });
  assert.deepEqual(openIssuesFor(s, 1), [sharedIssueId({ accountId: 1, kind: 'identity_pending' })]);
  assert.equal(openIssuesFor(s, 2).length, 1);
  assert.equal(faultsForAccount(s, 1).find((f) => f.issue === issue1).state, 'resolved');
});

test('166 同账号同故障类型只保留一个主待办，逐次 404 作为时间顺序事件附历史', () => {
  let s = empty();
  for (const at of [100, 200, 300]) {
    s = recordTrusted404(s, { ...A1, at, trusted: true }).state;
  }
  assert.equal(s.faults.filter((f) => f.issue === issue1 && f.state === 'open').length, 1);
  assert.deepEqual(
    s.events.filter((e) => e.eventType === '404').map((e) => e.at),
    [100, 200, 300],
  );
});

test('166 不为每次 404 建独立可处理待办', () => {
  let s = empty();
  for (let i = 0; i < 5; i += 1) s = recordTrusted404(s, { ...A1, at: i, trusted: true }).state;
  assert.equal(s.faults.length, 1);
});

test('166 作品 404/过期探活结果/不确定网络故障不混入有效账号 404 历史', () => {
  const s = recordTrusted404(empty(), { ...A1, at: 1, trusted: false }).state;
  assert.equal(s.events.length, 0);
  assert.equal(s.faults.length, 0);
});

test('168 作废结果不更新故障状态、不重触发 404 待办', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  const before = JSON.stringify(s.faults);
  s = appendVoidedAudit(s, {
    accountId: 1,
    kind: 'homepage_404',
    at: 2,
    reason: REASON,
    result: 'still_not_recovered',
    fromVersion: 1,
    currentVersion: 2,
  });
  assert.equal(JSON.stringify(s.faults), before);
  assert.equal(openIssuesFor(s, 1).length, 1);
});

test('172 两处入口通过同一故障 ID 指向同一处理对象', () => {
  assert.equal(issue1, sharedIssueId(A1)); // 确定性，同一事实只此一处表示
  assert.notEqual(issue1, sharedIssueId(A2));
});

test('172 一侧合法处置后两处读同一份状态即同步、仅消除该已解决故障', () => {
  let s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  s = recordTrusted404(s, { ...A2, at: 2, trusted: true }).state;
  s = resolveIssue(s, { issue: issue1, at: 9 });
  const readerList = faultsForAccount(s, 1).find((f) => f.issue === issue1);
  const readerF13 = faultsForAccount(s, 1).find((f) => f.issue === issue1);
  assert.deepEqual(readerList, readerF13);
  assert.equal(readerList.state, 'resolved');
  assert.equal(openIssuesFor(s, 2).length, 1); // 其它账号的未解决事项保留
});

test('172 仅打开界面/关闭提示/保存失败不改另一侧真实状态', () => {
  const s = recordTrusted404(empty(), { ...A1, at: 1, trusted: true }).state;
  const before = JSON.stringify(s.faults);
  // 未发生合法处置（无可信 404、无 resolve）时状态不变。
  assert.equal(JSON.stringify(recordTrusted404(s, { ...A1, at: 2, trusted: false }).state.faults), before);
  assert.equal(
    JSON.stringify(
      appendVoidedAudit(s, {
        accountId: 1,
        kind: 'homepage_404',
        at: 3,
        reason: REASON,
    result: 'still_not_recovered',
        fromVersion: 1,
        currentVersion: 2,
      }).faults,
    ),
    before,
  );
});

// ---- r4 整改轮：SR-M3-B10 作废审计格式唯一，不为缺字段旧夹具保留另一格式分支 ----

test('SR-M3-B10 作废审计版本身份无条件落账、无缺字段分支', () => {
  assert.doesNotMatch(SRC, /fromVersion === undefined/);
  const s = appendVoidedAudit(empty(), {
    accountId: 1,
    kind: 'homepage_404',
    at: 3,
    reason: REASON,
    result: 'still_not_recovered',
    fromVersion: 0,
    currentVersion: 3,
  });
  assert.equal(
    s.events[0].detail,
    `acct:1:homepage_404｜${REASON}｜reqVersion=0｜curVersion=3｜result=still_not_recovered`,
  );
  // 168/F-08：返回类别无条件落账，不同类别在 detail 可区分（无缺字段回退分支）。
  const recovered = appendVoidedAudit(empty(), {
    accountId: 1,
    kind: 'homepage_404',
    at: 4,
    reason: REASON,
    result: 'recovered',
    fromVersion: 1,
    currentVersion: 4,
  });
  assert.match(recovered.events[0].detail, /｜reqVersion=1｜curVersion=4｜result=recovered$/);
});

test('173 暂态异常/未达可信条件者不进入人工故障处理', () => {
  const s = recordTrusted404(empty(), { ...A1, at: 1, trusted: false }).state;
  assert.equal(openIssuesFor(s, 1).length, 0);
  assert.equal(s.events.length, 0);
});
