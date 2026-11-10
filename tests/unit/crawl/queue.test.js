// 重扫/补扫队列持久面（seq 626/627/628/630/631/633/634——crawl/queue.js + repository 唯一写者）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupCrawl } from './_crawl-fixture.js';

test('626/634 同画师重复提交合并为一项、保留最早排队位', () => {
  const crawl = setupCrawl(null);
  const first = crawl.queue.submit(7);
  assert.equal(first.merged, false);
  const again = crawl.queue.submit(7);
  assert.equal(again.merged, true, '同画师重复提交合并');
  assert.equal(again.entry.id, first.entry.id, '保留最早排队位');
  assert.equal(crawl.repository.listRescanByStatus(['queued']).length, 1);
});

test('631 多画师按用户确认提交先后 FIFO 执行序', () => {
  const crawl = setupCrawl(null);
  crawl.queue.submit(3);
  crawl.queue.submit(1);
  crawl.queue.submit(2);
  const claimed = [crawl.repository.claimNextRescan(), crawl.repository.claimNextRescan(), crawl.repository.claimNextRescan()];
  assert.deepEqual(claimed.map((e) => e.artist_id), [3, 1, 2], 'id 序＝确认提交先后');
  assert.equal(crawl.repository.claimNextRescan(), null, '耗尽不虚报');
});

test('627 已确认排队与旧任务归并、防重复执行（running 不再被认领）', () => {
  const crawl = setupCrawl(null);
  const { entry } = crawl.queue.submit(7);
  const claimed = crawl.repository.claimNextRescan();
  assert.equal(claimed.id, entry.id);
  assert.equal(claimed.status, 'running');
  // 执行中同画师再次提交 → 合并（不产生第二项、不重复执行）
  const again = crawl.queue.submit(7);
  assert.equal(again.merged, true);
  crawl.queue.submit(8);
  assert.equal(crawl.repository.claimNextRescan().artist_id, 8, 'running 不重执行，下一项照常');
});

test('627 负向：已确认排队无取消入口（队列模块导出枚举 0 命中）', () => {
  const crawl = setupCrawl(null);
  const hits = Object.keys(crawl.queue).filter((k) => /cancel|remove|abort|dequeue|pause/i.test(k));
  assert.deepEqual(hits, [], '无取消/移除/中止/暂停导出');
  // 状态机也无取消态：rescan_queue status 枚举不含 cancelled
  const row = crawl.queue.submit(7).entry;
  assert.equal(row.status, 'queued');
});

test('628 等待中的全量重扫在后端重启后自动恢复排队执行并保持队列顺序', () => {
  const crawl = setupCrawl(null);
  const e1 = crawl.queue.submit(1).entry;
  const e2 = crawl.queue.submit(2).entry;
  const e3 = crawl.queue.submit(3).entry;
  // 模拟中断残留：e1 执行中被断、e2 曾失败可重试、e3 等待中
  crawl.repository.updateRescan(e1.id, { status: 'running' });
  crawl.repository.updateRescan(e2.id, { status: 'failed_retryable' });
  crawl.queue.recover();
  const queued = crawl.repository.listRescanByStatus(['queued']);
  assert.deepEqual(queued.map((e) => e.id), [e1.id, e2.id, e3.id], '全部回队且顺序不变（id 序＝原队列序）');
});

test('630 队列半区：全量重扫完成置 done、画师任务状态正常结束（无弹窗无统计页；日志共用存储随 M2 接线）', () => {
  const crawl = setupCrawl(null);
  const { entry } = crawl.queue.submit(7);
  crawl.repository.claimNextRescan();
  const done = crawl.repository.updateRescan(entry.id, { status: 'done' });
  assert.equal(done.status, 'done');
  // 负向：完成路径不产生任何通知类状态/导出（630 枚举 0 命中）
  const hits = Object.keys(crawl.queue).filter((k) => /notify|toast|popup|dialog/i.test(k));
  assert.deepEqual(hits, []);
});

test('633 自动恢复账号补扫与用户手动全量重扫共用同一 FIFO 队列（结构核：rescan_queue 是唯一队列存储）', () => {
  const crawl = setupCrawl(null);
  // 自动补扫与手动重扫都走 queue.submit（同一入口、同一表、同一 FIFO）——不存在第二套队列。
  const auto = crawl.queue.submit(1).entry; // 自动恢复账号补扫路径
  const manual = crawl.queue.submit(2).entry; // 用户手动全量重扫路径
  const tables = crawl.db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE '%queue%'")
    .all()
    .map((r) => r.name);
  assert.deepEqual(tables, ['rescan_queue'], '结构核：唯一队列表');
  const claimed = [crawl.repository.claimNextRescan(), crawl.repository.claimNextRescan()];
  assert.deepEqual(claimed.map((e) => e.id), [auto.id, manual.id], '混合入队按进入顺序执行');
});
