// SUP-05 三档与插队、seq 619 去重、615 失败隔离——调度层判定（crawl/scheduler.js 唯一实现）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';

test('SUP-05 D019-1 三档：当前勾选档1、取消勾选降档2不取消不改内容、从未勾选档3', () => {
  let selected = new Set([1, 2]);
  const crawl = setupCrawl(null, { isSelected: (id) => selected.has(id) });
  const round = crawl.rounds.ensureStartupRound();
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }); // 档1
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' }); // 创建时勾选→档1
  selected = new Set([1]); // 画师 2 被取消勾选（未完成任务仍在）
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 3, scope: 'incremental' }); // 从未勾选→档3

  const first = crawl.scheduler.claimNext();
  assert.equal(first.artist_id, 1, '档1先调度');
  crawl.scheduler.complete(first.id);
  const second = crawl.scheduler.claimNext();
  assert.equal(second.artist_id, 2, '取消勾选后未完成任务降档2继续排队');
  assert.equal(second.status, 'running');
  assert.equal(second.tier, 2, '降档持久化');
  assert.equal(second.progress_json, null, '不改任务内容（进度/成果不动）');
  assert.equal(second.scope, 'incremental');
  crawl.scheduler.complete(second.id);
  const third = crawl.scheduler.claimNext();
  assert.equal(third.artist_id, 3, '从未勾选档3最后调度');
  assert.equal(third.tier, 3);
});

test('SUP-05 D019-2 优先级变化只改调度次序：不触发已完成相似度重算（进度/回执不重置）', () => {
  let selected = new Set([7]);
  const crawl = setupCrawl(null, { isSelected: (id) => selected.has(id) });
  const round = crawl.rounds.ensureStartupRound();
  const { task } = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 7, scope: 'incremental' });
  // 已完成的相似度配对以回执事件落账（1033）；优先级变化不得清掉这些事实。
  crawl.repository.appendTaskEvent({
    taskId: task.id, ts: crawl.clock(), kind: 'pair',
    detail: { workId: 9, source: 'Y', sourcePid: '10', coverOk: true, similarityOk: true },
  });
  crawl.repository.updateTask(task.id, { progressJson: JSON.stringify({ account: 0, record: 4 }) });
  selected = new Set(); // 取消勾选 → 触发重档位判定
  const next = crawl.scheduler.claimNext();
  assert.equal(next.id, task.id);
  assert.equal(next.tier, 2, '只改档位');
  assert.equal(next.progress_json, JSON.stringify({ account: 0, record: 4 }), '进度不重置');
  assert.equal(crawl.repository.listTaskEvents(task.id).length, 1, '已落回执不重算不重投');
});

test('SUP-05 D019-3 插队：高档排队存在时作品边界让位 yielding；高档结束后让位任务参与优先级选择被立即接续', () => {
  let selected = new Set();
  const crawl = setupCrawl(null, { isSelected: (id) => selected.has(id) });
  const round = crawl.rounds.ensureStartupRound();
  const low = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task; // 档3
  assert.equal(crawl.scheduler.claimNext().id, low.id);
  assert.equal(crawl.repository.getTask(low.id).status, 'running');
  // 无更高档排队：边界不让位
  assert.equal(crawl.scheduler.atBoundary(low), false);
  // 高档任务排队 → 边界让位
  selected = new Set([2]);
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' }); // 档1
  assert.equal(crawl.scheduler.atBoundary(low), true, '高档排队 → 让位');
  assert.equal(crawl.repository.getTask(low.id).status, 'yielding');
  // yielding 参与优先级选择（档位升序）：高档先于让位任务被取到
  assert.equal(crawl.scheduler.claimNext().artist_id, 2, '高档先执行');
  crawl.scheduler.complete(crawl.repository.listTasksByStatus(['running'])[0].id);
  // 高档结束：让位任务（yielding）直接被下一次认领取到，无需归队中转（D019-3 立即接续）
  const resumed = crawl.scheduler.claimNext();
  assert.equal(resumed.id, low.id, '高档结束后立即接续让位任务');
  assert.equal(resumed.status, 'running', '按持久化进度续跑');
});

test('619 抓取任务正在进行时连续触发刷新不重复创建相同抓取任务', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const first = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 5, scope: 'incremental' });
  assert.equal(first.created, true);
  const again = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 5, scope: 'incremental' });
  assert.equal(again.created, false, '进行中不新建');
  assert.equal(again.task.id, first.task.id, '同一任务身份');
  assert.equal(crawl.repository.listTasksByStatus(['queued', 'running', 'yielding']).length, 1);
});

test('615/632 失败任务独立自动重试：失败事件落账、状态可重试、不阻塞其他任务参选', () => {
  const crawl = setupCrawl(null);
  const round = crawl.rounds.ensureStartupRound();
  const a = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' }).task;
  const b = crawl.scheduler.ensureTask({ roundId: round.id, artistId: 2, scope: 'incremental' }).task;
  crawl.scheduler.failRetryable(a, 'fetch_failed');
  const failed = crawl.repository.getTask(a.id);
  assert.equal(failed.status, 'failed_retryable');
  assert.equal(failed.fail_count, 1, '失败次数累计（独立自动重试依据）');
  const events = crawl.repository.listTaskEvents(a.id);
  assert.equal(events.length, 1);
  assert.equal(events[0].kind, 'failure');
  assert.equal(events[0].detail.reason, 'fetch_failed');
  // 失败任务不参选（等重试回队），他画师任务照常被取到——615 不卡住其余画师。
  assert.equal(crawl.scheduler.claimNext().id, b.id);
});
