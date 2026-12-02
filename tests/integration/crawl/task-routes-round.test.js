// B04 M4 任务详情「最近一轮成果 / 历史轮次 / 来源进度」投影的集成证据（E02/E03/E07/E08）。
// 与 task-routes.test.js（列表/详情骨架/ui_pref/只读纪律）同属任务详情只读投影族，按功能边界
// 独立成文件（单文件 ≤20 KB）；夹具仍是 _task-fixture.js 唯一来源，未建第二套。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTaskFixture, NOW } from './_task-fixture.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

test('E02 单画师任务只统计本画师：同轮两画师互不串数（来源进度与最近一轮同口径）', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲');
  f.addArtist(2, '乙');
  const round = f.addRound({ batchId: 'b-e02' });
  const t1 = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
  const t2 = f.addTask({ roundId: round.id, artistId: 2, status: 'running' });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId: 11 });
  f.addWork({ roundId: round.id, artistId: 2, source: 'Y', workId: 21 });
  f.addWork({ roundId: round.id, artistId: 2, source: 'Y', workId: 22 });
  const base = await f.startServer();

  const d1 = await (await fetch(`${base}/api/dashboard/tasks/${t1.id}`)).json();
  const d2 = await (await fetch(`${base}/api/dashboard/tasks/${t2.id}`)).json();
  assert.equal(d1.task.cardCount, 1);
  assert.equal(d2.task.cardCount, 2);
  assert.equal(d1.sourceProgress[0].checked, 1, '甲只计自己的 1 件');
  assert.equal(d2.sourceProgress[0].checked, 2, '乙只计自己的 2 件');
  assert.equal(d1.lastRound.sources[0].checked, 1);
  assert.equal(d2.lastRound.sources[0].checked, 2);
  assert.equal(d1.lastRound.sources[0].newPages, 1);
  assert.equal(d2.lastRound.sources[0].newPages, 2);
});

test('E03 更早历史只含早于当前轮次的轮次：更晚轮次不得混入', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲');
  const oldRound = f.addRound({ batchId: 'r-old', startedAt: NOW - 5000 });
  const newRound = f.addRound({ batchId: 'r-new', startedAt: NOW - 1000 });
  const oldTask = f.addTask({ roundId: oldRound.id, artistId: 1, status: 'done' });
  f.addTask({ roundId: newRound.id, artistId: 1, status: 'done' });
  const base = await f.startServer();
  const d = await (await fetch(`${base}/api/dashboard/tasks/${oldTask.id}`)).json();
  assert.deepEqual(d.history.rounds.map((r) => r.roundId), [], '更晚轮次不得出现在更早历史');
  assert.equal(d.history.confirmedEmpty, true);
});

test('E07 已确认恢复的历史失败不再判当前异常；未恢复失败仍为异常', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲');
  const round = f.addRound({ batchId: 'b-e07' });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
  f.addEvent({ taskId: task.id, ts: NOW - 300, kind: 'failure', detail: { reason: 'timeout', source: 'Y', chainId: 'chain-1' } });
  f.addEvent({ taskId: task.id, ts: NOW - 200, kind: 'recovery', detail: { reason: 'recovered', source: 'Y', chainId: 'chain-1' } });
  f.addEvent({ taskId: task.id, ts: NOW - 100, kind: 'failure', detail: { reason: 'rate-limited', source: 'P', chainId: 'chain-2' } });
  const base = await f.startServer();
  const d = await (await fetch(`${base}/api/dashboard/tasks/${task.id}`)).json();
  const byKey = new Map(d.sourceProgress.map((s) => [s.key, s.hasAnomaly]));
  assert.equal(byKey.get('Y'), false, '同链已恢复 ⇒ 不得继续标当前异常');
  assert.equal(byKey.get('P'), true, '未恢复失败仍是当前异常');
  assert.equal(byKey.get('D'), false);
});

test('E08 最近一轮来源完整详情：未知集合不冒充 0，完整/部分作品数、待确认图片页与已重复图片页可查（不是摘要重复）', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲');
  const round = f.addRound({ batchId: 'b-e08' });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
  // 页全集不可核实的 P 作品（无页事实）：来源级完整/部分/待确认页数与已重复图片页一并不成立。
  f.addWork({ roundId: round.id, artistId: 1, source: 'P', workId: 31 });
  f.repository.settleRoundWorks(round.id); // 只有已结算行进本轮汇总（259 唯一结算粒度）
  const base = await f.startServer();
  const d = await (await fetch(`${base}/api/dashboard/tasks/${task.id}`)).json();
  const p = d.lastRound.sources.find((s) => s.key === 'P');
  // SR2-E01/G-CAND-212/329：来源详情键集固定为 key＋main＋7 个数据字段——无测量事实的「去重」
  // 已删，以跨来源归同证据（page_basis∈{pximg_p_url,md5_equal}）补「已重复图片页」；
  // 键集断言同时挡住「删了又加回」与「少给/多给一个字段」两种回归。main＝331/332 主/其他
  // 判定（服务端 source-order 唯一给出），UI 不再自带白名单。
  assert.deepEqual(
    Object.keys(p).sort(),
    ['checked', 'completeWorks', 'dupPages', 'key', 'main', 'newCount', 'newPages', 'partialWorks', 'pendingPages', 'validDetail'],
  );
  assert.equal(p.main, true, 'P 属三主来源');
  assert.equal(p.checked, 1);
  assert.equal(p.completeWorks, null, '未知集合的完整作品数不得以 0 冒充确证零');
  assert.equal(p.partialWorks, null, '未知集合的部分作品数不得以 0 冒充确证零');
  assert.equal(p.pendingPages, null, '未知集合的待确认图片页数同样不成立');
  assert.equal(p.dupPages, null, '未知集合的已重复图片页同样为 null，不以 0 代未知（仍承载未知态）');
  assert.equal(p.newPages, null, '不可核实来源的新收录图片页仍为 null（与已核实 0 分开承载）');
  // G-CAND-217/D013：不得在来源成果区新增「总页数未知作品数」一类汇总指标。
  assert.equal('unknownWorks' in p, false);
});

test('E09 G-CAND-212 三项互斥：跨来源去重证据轴产出 新增2／已重复2／待确认1；未知来源为 null', async (t) => {
  const f = createTaskFixture(t, { now: NOW });
  f.addArtist(1, '甲');
  const round = f.addRound({ batchId: 'b-e09', startedAt: NOW - 1000 });
  const task = f.addTask({ roundId: round.id, artistId: 1, status: 'running' });
  // G-CAND-212 原件自带五页示例落到真 :memory: 库：P 多页源逐页 pages_response 行定权威页号，
  // 跨来源归同证据按 admission (2)b 的真实载体 page_basis='md5_equal' 构造；页状态唯一权威
  // ＝settlement.pageStatesFromRows，counters 只按状态计数，不经 created_at 时间轴冒充重复。
  const workId = 41;
  f.addWork({ roundId: round.id, artistId: 1, source: 'P', workId });
  f.addWork({ roundId: round.id, artistId: 1, source: 'Y', workId });
  f.repository.settleRoundWorks(round.id);
  f.db.prepare('INSERT INTO work (id, created_at) VALUES (?, ?)').run(workId, NOW - 5000);
  const versions = createVersions(f.db);
  const v = (source, sourcePid, pageKey, pageBasis, extra = {}) =>
    versions.insertVersion({ workId, source, sourcePid, pageKey, pageBasis, now: NOW, ...extra });
  // p0/p1：P 的枚举页 + Y 的 md5_equal 归同行＝「经原规则已确认与 Y 来源收录图片重复」→ 已重复 2 张。
  v('P', 'sp-41', 'p0', 'pages_response', { contentKey: 'ck-p0', resolution: '800x600' });
  v('Y', 'sy-41', 'p0', 'md5_equal', { contentKey: 'ck-p0', resolution: '800x600' });
  v('P', 'sp-41', 'p1', 'pages_response', { contentKey: 'ck-p1', resolution: '800x600' });
  v('Y', 'sy-41', 'p1', 'md5_equal', { contentKey: 'ck-p1', resolution: '800x600' });
  // p2/p3：本轮真实新增（只有 P 的枚举行，无跨来源归同证据）。
  v('P', 'sp-41', 'p2', 'pages_response', { contentKey: 'ck-p2', resolution: '800x600' });
  v('P', 'sp-41', 'p3', 'pages_response', { contentKey: 'ck-p3', resolution: '800x600' });
  // p4：页行在册但 content_key/resolution 皆缺＝页身份尚未可靠确认 → 待确认 1 张。
  v('P', 'sp-41', 'p4', 'pages_response');
  const base = await f.startServer();
  const d = await (await fetch(`${base}/api/dashboard/tasks/${task.id}`)).json();
  const p = d.lastRound.sources.find((s) => s.key === 'P');
  const y = d.lastRound.sources.find((s) => s.key === 'Y');
  const dSrc = d.lastRound.sources.find((s) => s.key === 'D');
  // G-CAND-212 原件示例：新增 2 张、已重复 2 张、待确认 1 张，三项互斥。
  assert.equal(p.newPages, 2, '新增图片张数＝2');
  assert.equal(p.dupPages, 2, '已重复图片张数＝2（跨来源归同证据，非 created_at 时间轴）');
  assert.equal(p.pendingPages, 1, '待确认图片张数＝1（页身份不可核实）');
  assert.equal(p.newPages + p.dupPages + p.pendingPages, 5, '五页逐页归类，三项合计＝5，同一页不双计');
  // G-CAND-213 不回归：已重复页视为已收录、但绝不冒充本轮新增；有 1 页待确认 → 部分收录。
  assert.equal(p.completeWorks, 0, '不得因已重复页齐全而宣称完整（p4 未完成）');
  assert.equal(p.partialWorks, 1, '该作品按 work.id 去重只计 1 个部分收录作品');
  // r7 反例不再出现：跨来源归同证据的 Y 侧不构成第二份新增，同页也不被 Y／P 双记已重复。
  assert.equal(y.newPages, 0, 'Y 侧无本轮新增页＝已核实 0，不是 null（G-CAND-329 口径准确）');
  assert.equal(y.dupPages, 0, '已重复页归 P 多页源的权威页号，不与 Y 双计');
  assert.equal(y.pendingPages, 0, 'p4 待确认页属主是 P，不按 workSources 广播给 Y');
  assert.equal(dSrc.dupPages, null, '无登记行的来源已重复图片页为 null，不以 0 代未知');
});
