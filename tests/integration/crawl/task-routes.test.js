// B04 M4 任务内页取数端点集成（§5.1；真库＋真 handler）：
// 131/260 默认任务范围、132 任务行基础字段、133/244/249/262/299/313/321/326 详情载荷、
// 282 UI 偏好持久化、272 任务不可用如实 404、§5.3 S04 只读纪律（dashboard 面无写路径）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { createTaskServices } from '../../../src/server/crawl/task-routes.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { orderTimeline } from '../../../src/web/dashboard/task-state.js';
import { createTaskFixture, NOW, HOUR } from './_task-fixture.js';

test('131/260/132 GET /api/dashboard/tasks：默认四类＋滚动24h最近完成；其余状态经 allTasks 可查', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲画师');
  f.addArtist(2, '乙画师');
  const round = f.addRound({ batchId: 'b-m4-1' });
  f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
  f.addTask({ roundId: round.id, artistId: 2, status: 'queued' });
  f.addTask({ roundId: round.id, artistId: 1, status: 'failed_retryable' });
  f.addTask({ roundId: round.id, artistId: 1, status: 'done', createdAt: NOW - 2 * HOUR, completedAt: NOW - 2 * HOUR });
  f.addTask({ roundId: round.id, artistId: 2, status: 'done', createdAt: NOW - 25 * HOUR, completedAt: NOW - 25 * HOUR });
  f.addTask({ roundId: round.id, artistId: 2, status: 'failed_terminal' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  const base = await f.startServer();

  const res = await fetch(`${base}/api/dashboard/tasks`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.now, NOW);
  assert.equal(body.windowMs, 24 * HOUR, '260：连续 24h 滚动窗口');
  assert.equal(body.allTasks.length, 6, '131：其余状态不因默认筛选被删除');
  assert.deepEqual(
    body.tasks.map((r) => r.status).sort(),
    ['failed_retryable', 'queued', 'running', 'done'].sort(),
    '131：需关注三类 + 最近完成；25h 前的 done 与 failed_terminal 不默认出现',
  );
  const recent = body.tasks.find((r) => r.status === 'done');
  assert.equal(recent.recentCompleted, true);
  assert.equal(recent.completedAt, NOW - 2 * HOUR);
  assert.equal(recent.artistName, '甲画师');
  assert.equal(recent.cardCount, 1, '132：卡片数＝本轮该画师真实在册登记行');
  assert.equal(recent.pagesCompleted, null, '132：无可靠页数事实如实未知，不构造');
  assert.equal(recent.pagesCompleted ?? 'unknown', 'unknown');
  // 132：其余合法字段仍在（过程/失败次数/任务标识/来源/状态变化记录）
  assert.equal(typeof recent.id, 'number');
  assert.equal(recent.roundId, round.id);
  assert.equal(typeof recent.tier, 'number');
  assert.equal(recent.scope, 'incremental');
  assert.equal(typeof recent.failCount, 'number');
  assert.equal(typeof recent.createdAt, 'number');
  assert.equal(typeof recent.updatedAt, 'number');
  assert.equal(recent.progress, null);
});

test('260 完成时刻按真实 updated_at 判定，不按日历日/UI 首次打开时刻；不伪造完成记录', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲');
  const round = f.addRound({ batchId: 'b-m4-2' });
  f.addTask({ roundId: round.id, artistId: 1, status: 'done', createdAt: NOW - 23 * HOUR, completedAt: NOW - 23 * HOUR });
  f.addTask({ roundId: round.id, artistId: 1, status: 'done', createdAt: NOW - 24 * HOUR - 1, completedAt: NOW - 24 * HOUR - 1 });
  f.setNow(NOW + 10 * HOUR); // 「当前时刻」推进：窗口随真实当前时刻滚动，不冻结在首次打开
  const base = await f.startServer();
  const body = await (await fetch(`${base}/api/dashboard/tasks`)).json();
  assert.equal(body.tasks.length, 0, '两条都滚出推进后的 24h 窗口 → 默认不出现');
  assert.equal(body.allTasks.length, 2, '但仍可从全部任务集查询，未删除');
});

test('306/308 同链失败→恢复：真库调度落链关联、投影顶层 chainId、合并为1条且恢复为内部末步', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲画师');
  const round = f.addRound({ batchId: 'b-m4-chain' });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'queued' });
  const scheduler = createScheduler({ repository: f.repository, isSelected: () => true, clock: () => f.now() });
  f.setNow(NOW - 3000);
  scheduler.failRetryable(task, 'timeout');                                   // 首次失败 → 开链
  f.setNow(NOW - 2000);
  scheduler.failRetryable(f.repository.getTask(task.id), 'rate-limited');     // 重试再失败 → 复用同链
  f.setNow(NOW - 1000);
  scheduler.complete(task.id);                                                // 真实完成 → 确认恢复

  // 投影顶层键集＝e2e 载荷（tests/e2e/dashboard/_task-payload.js EVENTS）同形锚点。
  // 261-09/10：真实失败类型由 detail.type 投影提升到顶层，键集随之固定含 type（值如实 null/类型）。
  const d = f.view.taskDetail(task.id);
  assert.deepEqual(
    Object.keys(d.events[0]).sort(),
    ['chainId', 'detail', 'id', 'kind', 'source', 'summary', 'ts', 'type'],
    '306：投影键集固定，e2e 载荷逐字段对齐此形',
  );
  assert.equal(d.events.length, 3);
  const chainId = `task-${task.id}-chain-1`;
  for (const e of d.events) {
    assert.equal(e.chainId, chainId, '133/306：同一故障链可验证关联（三次事件同 chainId）');
    assert.equal(e.detail.chainId, chainId, '链关联存于原始 detail，不以摘要替代');
  }

  // 306：同链失败→恢复合并为 1 条；308：内部正序含末位恢复步；证据可展开。
  const merged = orderTimeline(d.events);
  assert.equal(merged.length, 1, '306：同链失败+恢复合并为 1 条顶层恢复条目（mergedCount=1）');
  assert.equal(merged[0].merged, true);
  assert.equal(merged[0].firstFailedAt, NOW - 3000);
  assert.equal(merged[0].confirmedAt, NOW - 1000, '按真实恢复确认时间参加倒序');
  assert.deepEqual(merged[0].steps.map((s) => s.summary), ['timeout', 'rate-limited', 'recovered'], '308：首次失败→再失败→恢复，内部末步为恢复');
  assert.equal(merged[0].steps[2].kind, 'recovery');
  assert.equal(merged[0].steps[2].detail.chainId, chainId, '证据可展开：恢复步保留原始链关联 detail');
});

test('306 反例：无失败史任务完成不臆造恢复；新失败开新链不与旧链混淆', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲画师');
  const round = f.addRound({ batchId: 'b-m4-chain-2' });
  const clean = f.addTask({ roundId: round.id, artistId: 1, status: 'queued' });
  const scheduler = createScheduler({ repository: f.repository, isSelected: () => true, clock: () => f.now() });
  scheduler.complete(clean.id);
  assert.equal(f.view.taskDetail(clean.id).events.length, 0, '无失败史→无恢复事件，不臆造恢复结果');

  const broken = f.addTask({ roundId: round.id, artistId: 1, status: 'queued' });
  scheduler.failRetryable(broken, 'timeout');            // 链 1
  f.setNow(f.now() + 1000);
  scheduler.complete(broken.id);
  f.setNow(f.now() + 1000);
  scheduler.failRetryable(f.repository.getTask(broken.id), 'timeout');    // 链 2：恢复后新失败
  const events = f.repository.listTaskEvents(broken.id);
  assert.equal(events[0].detail.chainId, `task-${broken.id}-chain-1`);
  assert.equal(events[1].kind, 'recovery');
  assert.equal(events[1].detail.chainId, `task-${broken.id}-chain-1`, '恢复确认与失败同链');
  assert.equal(events[2].detail.chainId, `task-${broken.id}-chain-2`, '恢复后新失败开新链，不与旧链混淆');
  assert.equal(f.view.taskDetail(broken.id).events.filter((e) => e.chainId === `task-${broken.id}-chain-2`).length, 1, '未恢复新链仍独立，不误标已恢复');
});

test('133/244/249/262/299/313/321/326 GET /api/dashboard/tasks/:id：详情只读投影', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲画师');
  const round = f.addRound({ batchId: 'b-m4-3' });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running', progress: { account: 0, record: 7 } });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 21 });
  f.addEvent({ taskId: task.id, ts: NOW - 500, kind: 'failure', detail: { reason: 'timeout', source: 'P' } });
  f.addEvent({ taskId: task.id, ts: NOW - 400, kind: 'pair', detail: { source: 'P', sourcePid: 'x' } });
  const base = await f.startServer();

  const res = await fetch(`${base}/api/dashboard/tasks/${task.id}`);
  assert.equal(res.status, 200);
  const d = await res.json();
  assert.equal(d.task.id, task.id);
  assert.equal(d.task.artistName, '甲画师');
  assert.deepEqual(d.task.progress, { account: 0, record: 7 }, '262：真实已持久化游标');
  assert.equal(d.round.batchId, 'b-m4-3');
  assert.equal(d.round.status, 'open');
  assert.equal(typeof d.round.startedAt, 'number');

  // 133/299：时间线只收真实事件（pair 回执不是失败/恢复事件），按发生时间倒序，保留原始 detail。
  assert.equal(d.events.length, 1);
  assert.equal(d.events[0].kind, 'failure');
  assert.equal(d.events[0].source, 'P');
  assert.equal(d.events[0].summary, 'timeout');
  assert.deepEqual(d.events[0].detail, { reason: 'timeout', source: 'P' }, '不以摘要代替详细事件');
  assert.equal(typeof d.events[0].ts, 'number');
  assert.equal(typeof d.events[0].id, 'number');

  // 135—142/262：来源进度 Y/P/D 三态；无可核实事实一律 null＝未知（不以 0 代）。
  assert.deepEqual(d.sourceProgress.map((s) => s.key), ['Y', 'P', 'D']);
  const y = d.sourceProgress[0];
  assert.equal(y.checked, 1, '136：本轮真实检查记录数取 counters 权威统计');
  assert.equal(y.cursor, null, '135：Y 游标无可靠事实→未知');
  assert.equal(y.boundary, null);
  assert.equal(y.candidates, null);
  assert.equal(y.processed, null);
  assert.equal(y.done, null);
  assert.equal(y.aggregateState, 'unknown');
  assert.equal(y.reason, null);
  assert.equal(y.evidence, null);
  assert.equal(y.checkedAt, null);
  assert.deepEqual(y.uidStates, [], '141/142：不新增逐 UID 候选数，无可核状态→空');
  assert.equal(y.hasAnomaly, false);
  assert.equal(d.sourceProgress[1].hasAnomaly, true, '290：失败事件绑定 P 来源＝可信异常');

  // 313/321/432：YID/PID/DID 三来源卡 + 整轮三固定 KPI（缺可信数保留 null＝未知/待核实）。
  assert.deepEqual(d.lastRound.sources.map((s) => s.key), ['Y', 'P', 'D']);
  assert.equal(d.lastRound.sources[0].checked, 1);
  assert.equal(d.lastRound.sources[0].newPages, 1);
  assert.deepEqual(d.lastRound.summary.kpis.map((k) => k.key), ['newPages', 'completeWorks', 'partialWorks']);
  for (const kpi of d.lastRound.summary.kpis) assert.ok('value' in kpi);
  assert.ok(Array.isArray(d.lastRound.summary.rows));
  for (const row of d.lastRound.summary.rows) { assert.ok('key' in row); assert.ok('value' in row); }

  // 244/249/326/SUP-03：无其他真实轮次 → 确证空历史。
  assert.equal(d.history.confirmedEmpty, true);
  assert.deepEqual(d.history.rounds, []);

  // 272：任务确已不存在 → 如实 404，不伪造成功；非法 id → 400。
  assert.equal((await fetch(`${base}/api/dashboard/tasks/999999`)).status, 404);
  assert.equal((await fetch(`${base}/api/dashboard/tasks/abc`)).status, 400);
});

test('326/SUP-03 历史轮次按真实开始时间倒序，最近一轮不重复进旧历史', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲');
  const r1 = f.addRound({ batchId: 'old-1', startedAt: NOW - 5000 });
  const r2 = f.addRound({ batchId: 'old-2', startedAt: NOW - 3000 });
  const cur = f.addRound({ batchId: 'cur', startedAt: NOW - 1000 });
  for (const r of [r1, r2, cur]) f.addTask({ roundId: r.id, artistId: 1, status: 'done' });
  const base = await f.startServer();
  const curTask = f.repository.listTasksByStatus(['done']).find((x) => x.round_id === cur.id);
  const d = await (await fetch(`${base}/api/dashboard/tasks/${curTask.id}`)).json();
  assert.equal(d.history.confirmedEmpty, false, '有确证旧轮次时不得显示「暂无记录」');
  assert.deepEqual(d.history.rounds.map((r) => r.roundId), [r2.id, r1.id], '326：最近旧轮次在前');
  assert.equal(d.history.rounds.some((r) => r.roundId === cur.id), false, '最新轮留在最近一轮成果，不重复');
  assert.equal(typeof d.history.rounds[0].batchId, 'string');
  assert.equal(typeof d.history.rounds[0].startedAt, 'number');
  assert.equal(d.history.rounds[0].snapshot, null);
});

test('282 GET/PUT /api/ui-prefs/task_split_ratio：跨 reader 持久化；页码不入 ui_pref（SUP-09/10）', async (t) => {
  const f = createTaskFixture(t);
  const base = await f.startServer();
  assert.equal((await (await fetch(`${base}/api/ui-prefs/task_split_ratio`)).json()).value, null, '未设置＝null');

  const put = await fetch(`${base}/api/ui-prefs/task_split_ratio`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value: 0.42 }),
  });
  assert.equal(put.status, 200);
  assert.deepEqual(await put.json(), { key: 'task_split_ratio', value: '0.42' });
  // 新 reader（模拟刷新/重启）仍读到同一值＝014 持久化，非会话内存。
  assert.equal(createUiPrefs(f.db).get('task_split_ratio'), '0.42');
  assert.equal((await (await fetch(`${base}/api/ui-prefs/task_split_ratio`)).json()).value, '0.42');

  // 边界：非法比例不落库。
  for (const value of [0, 1, -0.1, 1.5, 'x', null]) {
    const bad = await fetch(`${base}/api/ui-prefs/task_split_ratio`, {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value }),
    });
    assert.equal(bad.status, 400, `非法 ratio ${String(value)} 应 400`);
  }
  assert.equal(createUiPrefs(f.db).get('task_split_ratio'), '0.42', '非法写入不改既有值');
  // 282/SUP-09/10：只登记一个 key；页码类键 404，不落表。
  assert.equal((await fetch(`${base}/api/ui-prefs/task_page`)).status, 404);
  assert.equal((await fetch(`${base}/api/ui-prefs/page`, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value: 3 }),
  })).status, 404);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM ui_pref').get().n, 1);
});

test('§5.3 S04 只读纪律：dashboard 面全部 GET，无探活/重试/切换/清理/取消任何写路径', (t) => {
  const f = createTaskFixture(t);
  const dash = f.routes.filter((r) => r.path.startsWith('/api/dashboard'));
  assert.deepEqual(
    dash.map((r) => `${r.method} ${r.path}`),
    ['GET /api/dashboard/tasks', 'GET /api/dashboard/tasks/:id'],
  );
  assert.deepEqual(dash.filter((r) => r.method !== 'GET'), []);
  for (const forbidden of ['probe', 'retry', 'switch', 'clear', 'cancel', 'cleanup', 'rescan', 'refresh', 'download']) {
    assert.equal(f.routes.some((r) => r.path.startsWith('/api/dashboard') && r.path.includes(forbidden)), false, forbidden);
  }
});

test('组合根装配面 createTaskServices：真库上六端点齐备且可服务', async (t) => {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  const repository = createCrawlRepository(db);
  const routes = createTaskServices({
    db,
    repository,
    listVersions: createVersions(db).listByWork,
    artistName: () => null,
    clock: () => NOW,
  });
  assert.deepEqual(routes.map((r) => `${r.method} ${r.path}`), [
    'GET /api/dashboard/tasks',
    'GET /api/dashboard/tasks/:id',
    'GET /api/ui-prefs/:key',
    'PUT /api/ui-prefs/:key',
    // B10 seq 84：只有这两个集合型偏好开增量写入。
    'PATCH /api/ui-prefs/waterfall_hotkeys',
    'PATCH /api/ui-prefs/waterfall_blacklist',
  ]);
});
