// SUP-11（D020-4 后发裁决）集成用例：触发 G200 真实清零自动退出前后，已建成两类持久数据
// 快照完全相同——画师勾选集（artist_selection）与人工待办与审核历史（review_item/review_decision）。
// 其余三类（抓取任务与历史成果、下载任务与已下载文件、UI 偏好）本批未建，按方案 §9.4 跨批登记
// （1092→B04、738→B06、282/128→B04/B05），本文件不代验、不产生这三类证据。
// 归零自动退出的 UI 行为（自动退出、草稿恢复、3 秒提示出现与消失）由 e2e seq 192/196
// 承载（整改 r1 起 192/196 预置非空草稿并断言「提示可见期间原草稿已恢复并应用」——
// 集成测试不运行 UI，草稿是会话态，该分支的运行证据只能在 e2e 层产生）；本文件在集成层
// 断言：触发归零的领域事实（最后一条 open 待办经真实决策端点结项，review-changed 已发布）
// 之外，两类持久数据逐字段零变更，且后续读取面轮询（自动退出的数据来源）不产生任何写入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { attributionFixture, startServer, call } from '../attribution/_fixture.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createPanelRoutes } from '../../../src/server/artist-panel/routes.js';
import { createAttributionRoutes } from '../../../src/server/attribution/routes.js';
import { createEventStream } from '../../../src/server/artist-panel/stream.js';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';
import { recordTrusted404 } from '../../../src/server/account-health/faults.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';

function m6ServerFixture(t) {
  const fixture = attributionFixture(t);
  const stream = createEventStream();
  const health = createAccountHealthRepository(fixture.db);
  const routes = [
    ...createIdentityRoutes({ repo: fixture.identityRepo }),
    ...createPanelRoutes({ repo: fixture.identityRepo, health, stream, societies: fixture.societies }),
    ...createAttributionRoutes({ review: fixture.review, ai: fixture.ai, societies: fixture.societies }),
  ];
  return { ...fixture, health, routes };
}

// ---- 两类持久数据快照（只读助手，一律经仓储公开面）----

function selectionSnapshot(repo) {
  return repo.listSelection().join(',');
}

function reviewSnapshot(attributionRepo) {
  return attributionRepo.listItems().map((item) => ({
    id: item.id,
    kind: item.kind,
    subjectKey: item.subjectKey,
    status: item.status,
    note: item.note,
    evidence: JSON.stringify(item.evidence),
    decisions: attributionRepo.listDecisions(item.id).map((d) => ({
      id: d.id,
      itemId: d.itemId,
      verdict: d.verdict,
      payload: JSON.stringify(d.payload),
      before: JSON.stringify(d.before),
      supersedes: d.supersedes,
      status: d.status,
      at: d.at,
    })),
  }));
}

test('SUP-11 归零自动退出触发前后：勾选集与人工待办/审核历史除合法结项外零变更；读取面轮询零写入', async (t) => {
  const fixture = m6ServerFixture(t);
  const { routes, identityRepo, attributionRepo, health, events } = fixture;
  const base = await startServer(t, routes);

  // 种子：画师（初始勾选）+ 勾选集置位 + 账号 + 可信 404 主待办（共享故障 ID）
  const artistId = registerArtist(identityRepo);
  identityRepo.setSelection(artistId, true);
  const { account } = writeBinding(identityRepo, {
    artistId, platform: 'p', accountUid: 'u-1', displayName: '甲', origin: 'manual',
  });
  const prev = health.getFaultState();
  const recorded = recordTrusted404(prev, { accountId: account.id, kind: 'homepage_404', at: new Date().toISOString(), trusted: true });
  assert.equal(recorded.created, true);
  health.putFaultState(prev, recorded.state);
  const issue = `acct:${account.id}:homepage_404`;

  // 异常集合成员资格前提：该画师账号 open 故障 issue 命中一条 open 待办（客户端 exceptionIds 的两个输入）
  const item = await call(base, '/api/review/items', {
    method: 'POST',
    body: {
      kind: 'source_conflict',
      subjectKey: issue,
      evidence: [{ type: 'fault_issue', issue, at: new Date().toISOString() }],
    },
  });
  assert.equal(item.body.created, true);
  const panelBefore = await call(base, '/api/artist-panel');
  const row = panelBefore.body.artists.find((r) => r.artistId === artistId);
  assert.ok(row.accounts.some((a) => a.health.faults.some((f) => f.issue === issue)), 'open 故障应在读取面可见');
  assert.equal(attributionRepo.listItems({ status: 'open' }).some((i) => i.subjectKey === issue), true);

  const selectionBefore = selectionSnapshot(identityRepo);
  const reviewBefore = reviewSnapshot(attributionRepo);

  // 触发 G200 归零：最后一条有效待办经真实决策端点成功处理并持久保存
  const decision = await call(base, `/api/review/items/${item.body.item.id}/decision`, {
    method: 'POST',
    body: { verdict: 'confirm' },
  });
  assert.equal(decision.status, 200);
  assert.equal(decision.body.item.status, 'resolved');

  // 归零成立：open 待办中不再有该 issue（自动退出触发条件成立；UI 退出由 e2e seq 192 承载）
  assert.equal(attributionRepo.listItems({ status: 'open' }).some((i) => i.subjectKey === issue), false);

  // 两类快照比对：勾选集完全相同；待办/审核历史 diff 恰＝本次合法结项（逐字段：
  // 仅 status 变更 + 新增一条决策审计；kind/subjectKey/note/evidence 等全部持久字段逐一相同）
  assert.equal(selectionSnapshot(identityRepo), selectionBefore, '画师勾选集不得因归零自动退出而变更');
  const reviewAfter = reviewSnapshot(attributionRepo);
  assert.equal(reviewAfter.length, reviewBefore.length, '不得新增/删除待办事项');
  const beforeById = new Map(reviewBefore.map((r) => [r.id, r]));
  let changedItems = 0;
  for (const after of reviewAfter) {
    const before = beforeById.get(after.id);
    if (JSON.stringify(before) === JSON.stringify(after)) continue;
    changedItems += 1;
    assert.equal(after.id, item.body.item.id);
    // 合法结项只允许 status 与新增决策审计两类变化，其余持久字段逐字段相同（M6S-E02）
    assert.equal(after.kind, before.kind, 'kind 不得被结项改写');
    assert.equal(after.subjectKey, before.subjectKey, 'subjectKey 不得被结项改写');
    assert.equal(after.note, before.note, 'note 不得被结项改写');
    assert.equal(after.evidence, before.evidence, 'evidence 不得被结项改写');
    assert.equal(before.status, 'open');
    assert.equal(after.status, 'resolved');
    assert.deepEqual(before.decisions, []);
    assert.equal(after.decisions.length, 1);
    assert.equal(after.decisions[0].verdict, 'confirm');
    assert.equal(after.decisions[0].itemId, after.id);
    assert.equal(after.decisions[0].supersedes, null);
    assert.equal(after.decisions[0].status, 'applied');
  }
  assert.equal(changedItems, 1, '审核历史变更恰为操作者本次结项');

  // 自动退出触发链的领域侧事实（M6S-E01 集成层可断言部分）：真实决策端点成功后，
  // review 域事件已发布——客户端（SSE → 重取 → 集合空 → 自动退出并恢复草稿）的唯一触发源。
  assert.equal(events.some((e) => e.kind === 'review'), true, '结项后应发布 review 域触发事件');

  // 读取面轮询（自动退出的数据来源）零写入：连续两次 GET 不产生新事件、快照稳定
  const eventsAfterDecision = events.length;
  await call(base, '/api/artist-panel');
  await call(base, '/api/artist-panel');
  assert.equal(events.length, eventsAfterDecision, '读取面不得产生任何领域写入事件');
  assert.equal(selectionSnapshot(identityRepo), selectionBefore);
  assert.deepEqual(reviewSnapshot(attributionRepo), reviewAfter);

  // 3 秒提示（G204）：会话级 UI 状态（shell/store.js），无服务端持久表示——
  // 提示出现与消失不触及任何持久域：结项后无进一步领域事件即为本断言的集成层证据。
});
