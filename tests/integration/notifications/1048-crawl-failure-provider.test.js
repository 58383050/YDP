// seq 1048 (G24): B04 数据面＝抓取域真实 failed_retryable 任务与其失败事件。
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { subjectOf } from '../../../src/web/shell/notification-text.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createEngine } from '../../../src/server/crawl/engine.js';
import { notificationEnv } from './_fixture.js';

async function failingTask(t) {
  const env = await notificationEnv(t).boot();
  // F-01：已不存在的画师没有可处理的失败——卡片只对在册画师出（本夹具播种该画师）。
  env.db.exec("INSERT INTO artist (id, status) VALUES (9, 'confirmed')");
  const time = { now: 100 };
  const scheduler = createScheduler({ repository: env.crawlRepo, isSelected: () => false, clock: () => time.now });
  const round = env.crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 1 });
  const { id } = env.crawlRepo.createTask({ roundId: round.id, artistId: 9, tier: 1, scope: 'incremental', now: 2 });
  const fail = (type, now) => {
    time.now = now;
    scheduler.failRetryable(env.crawlRepo.getTask(id), `${type} failed`, type);
  };
  const b04 = async () => (await env.get('/api/notifications')).cards.filter((card) => card.code === 'B04');
  return { scheduler, id, fail, b04, db: env.db };
}

test('B08-1048 抓取失败任务出普通区 B04 卡，次数与时间取实况，任务完成后不再出卡', async (t) => {
  const { scheduler, id, fail, b04 } = await failingTask(t);
  assert.deepEqual(await b04(), []);
  fail('fetch', 100);
  fail('fetch', 300);
  const [card] = await b04();
  assert.deepEqual([card.zone, card.count, card.lastAt], ['normal', 2, 300]);
  scheduler.complete(id);
  assert.deepEqual(await b04(), []);
});

test('B08-1054 N04_OPEN_CRAWL_CHAIN 生产引擎连续失败回队后 B04 仍在，恢复后消失', async (t) => {
  const { db, crawlRepo, get } = await notificationEnv(t).boot();
  db.exec("INSERT INTO artist (status) VALUES ('confirmed')");
  let now = 0;
  const clock = () => (now += 1);
  const scheduler = createScheduler({ repository: crawlRepo, isSelected: () => true, clock });
  const round = crawlRepo.createRound({ batchId: 'b1', kind: 'incremental', startedAt: 1 });
  const { task } = scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const engine = createEngine({
    repository: crawlRepo,
    scheduler,
    clock,
    // 第二轮把失败任务重新排队后，用导入闸停在下一次认领之前，观察仍开放的故障链。
    isImportPending: () => {
      const current = crawlRepo.getTask(task.id);
      return current.status === 'queued' && current.fail_count === 2;
    },
    accountsOf: () => [{ platform: 'Y', accountUid: 'fixture' }],
    fetchRecords: async () => {
      throw new Error('connection');
    },
  });
  await engine.runTasks();
  assert.equal(crawlRepo.getTask(task.id).status, 'failed_retryable');
  await engine.runTasks();
  assert.equal(crawlRepo.getTask(task.id).status, 'queued');
  const failures = crawlRepo.listTaskEvents(task.id).filter((event) => event.kind === 'failure');
  assert.equal(failures.length, 2);

  const b04 = async () => (await get('/api/notifications')).cards.filter((card) => card.code === 'B04');
  assert.deepEqual((await b04()).map((card) => [card.key, card.count, card.lastAt, card.state]), [
    ['B04:1:crawl', 2, failures[1].ts, 'queued'],
  ]);
  // 恢复事件落账即撤卡，即使任务尚未置为完成。
  crawlRepo.appendTaskEvent({
    taskId: task.id, ts: clock(), kind: 'recovery', detail: { chainId: failures[0].detail.chainId },
  });
  assert.deepEqual(await b04(), []);
});

test('B08-1054 N01_DISTINCT_TYPES 真实调度器写入的 fetch 与 save 失败分卡', async (t) => {
  const { fail, b04 } = await failingTask(t);
  fail('fetch', 100);
  fail('save', 200);
  assert.deepEqual((await b04()).map((card) => [card.key, card.count, card.lastAt]), [
    ['B04:9:save', 1, 200],
    ['B04:9:fetch', 1, 100],
  ]);
});

test('1048 B04 失败卡按当前目录显示，保留原任务和错误类型', async (t) => {
  const { db, id, fail, b04 } = await failingTask(t);
  fail('fetch', 100);
  assert.equal(subjectOf((await b04())[0]), '画师 #9 · fetch');
  createLibraryRepository(db).upsertFolder({ artistId: 9, relPath: '画师甲' });
  const [card] = await b04();
  assert.equal(subjectOf(card), '画师甲 · fetch');
  assert.deepEqual(card.target, { kind: 'crawl-failure', taskId: id });
});
