// 轮次批次身份与重启恢复集成（seq 614/616/619/621/628/1100 判定；真库重开，非 mock）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { decideFetchMode } from '../../../src/server/crawl/scope.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';

const CRAWL_SRC = fileURLToPath(new URL('../../../src/server/crawl', import.meta.url));

function boot(db, clock) {
  const repository = createCrawlRepository(db);
  return {
    repository,
    // listVersions 必填注入（与生产组合根同源：platform/works/versions.js 唯一查询实现）。
    rounds: createRounds({ repository, clock, listVersions: createVersions(db).listByWork }),
    scheduler: createScheduler({ repository, isSelected: () => true, clock }),
    queue: createRescanQueue({ repository, clock }),
  };
}

function tempDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b04-m1-'));
  const file = path.join(dir, 'crawl.db');
  const db = openDatabase(file);
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return { db, dir, file };
}

test('614 已收录画师的新作品自动检查仅在应用启动时按既有调度触发：启动登记创建增量轮；无定时器注册（S09/1100）', (t) => {
  let n = 1700000000000;
  const clock = () => (n += 1);
  const { db } = tempDb(t);
  const { rounds } = boot(db, clock);
  const round = rounds.ensureStartupRound();
  assert.equal(round.kind, 'incremental');
  assert.equal(round.status, 'open');
  // 负向：无 06:00 定时、无手动新轮入口——rounds/scheduler/queue/engine 源面无任何定时器注册
  const BANNED = /setInterval|setTimeout|cron|node-schedule/;
  for (const f of ['rounds.js', 'scheduler.js', 'queue.js', 'engine.js']) {
    const text = fs.readFileSync(path.join(CRAWL_SRC, f), 'utf8');
    assert.equal(BANNED.test(text), false, `crawl/${f} 无定时器注册（唯一触发位＝启动链）`);
  }
});

test('614/248 批次身份跨重启延续：重开同一库再启动登记复用同 batch_id，不新建轮次', (t) => {
  let n = 1700000000000;
  const clock = () => (n += 1);
  const { file } = tempDb(t);
  const db1 = openDatabase(file);
  migrate(db1);
  const first = boot(db1, clock).rounds.ensureStartupRound();
  db1.close();
  // 重启：重开库（migrate 幂等）→ 未关闭轮次复用
  const db2 = openDatabase(file);
  migrate(db2);
  const second = boot(db2, clock).rounds.ensureStartupRound();
  assert.equal(second.id, first.id, '复用未关闭轮次');
  assert.equal(second.batch_id, first.batch_id, '批次身份延续');
  db2.close();
});

test('616/621 后台重启后恢复未完成的画师抓取管理状态和任务：中断任务回队且已持久化进度保留', (t) => {
  let n = 1700000000000;
  const clock = () => (n += 1);
  const { file } = tempDb(t);
  const db1 = openDatabase(file);
  migrate(db1);
  const d1 = boot(db1, clock);
  const round = d1.rounds.ensureStartupRound();
  const { task } = d1.scheduler.ensureTask({ roundId: round.id, artistId: 5, scope: 'incremental' });
  d1.scheduler.claimNext(); // → running
  d1.repository.updateTask(task.id, { progressJson: JSON.stringify({ account: 1, record: 7 }) });
  db1.close();
  // 重启：恢复并持续处理——回队、进度原样、不重复已完成工作
  const db2 = openDatabase(file);
  migrate(db2);
  const d2 = boot(db2, clock);
  d2.rounds.ensureStartupRound(); // 启动登记（含 recover）
  d2.scheduler.recover();
  const restored = d2.repository.getTask(task.id);
  assert.equal(restored.status, 'queued', '中断任务恢复排队');
  assert.equal(restored.progress_json, JSON.stringify({ account: 1, record: 7 }), '合法持久化进度保留（621 续跑点）');
  assert.equal(restored.fail_count, 0, '恢复不制造失败事实');
  db2.close();
});

test('628/631 等待中的画师全量重扫在后端重启后自动恢复排队执行并保持队列顺序', (t) => {
  let n = 1700000000000;
  const clock = () => (n += 1);
  const { file } = tempDb(t);
  const db1 = openDatabase(file);
  migrate(db1);
  const d1 = boot(db1, clock);
  const e1 = d1.queue.submit(1).entry;
  const e2 = d1.queue.submit(2).entry;
  d1.repository.claimNextRescan(); // e1 → running（执行中被断）
  d1.queue.submit(3);
  db1.close();
  const db2 = openDatabase(file);
  migrate(db2);
  const d2 = boot(db2, clock);
  d2.queue.recover();
  const queued = d2.repository.listRescanByStatus(['queued']);
  assert.deepEqual(queued.map((e) => e.id), [e1.id, e2.id, queued[2].id], '恢复排队且顺序不变');
  assert.equal(queued[0].artist_id, 1);
  assert.equal(queued[1].artist_id, 2);
  db2.close();
});

test('619 启动登记重复执行（连续触发）不重复创建相同抓取任务；617 范围判定依据账号收录状态落任务', (t) => {
  let n = 1700000000000;
  const clock = () => (n += 1);
  const { db } = tempDb(t);
  // 账号收录状态：画师 1 已完成首次全量（增量）、画师 2 未完成（首次全量）
  db.prepare("INSERT INTO artist (id, status) VALUES (1, 'confirmed')").run();
  db.prepare("INSERT INTO artist (id, status) VALUES (2, 'confirmed')").run();
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name, status, first_full_done) VALUES (1, 'Y', 'u1', 'u1', 'active', 1)").run();
  db.prepare("INSERT INTO account (artist_id, platform, account_uid, display_name, status, first_full_done) VALUES (2, 'Y', 'u2', 'u2', 'active', 0)").run();
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (1)').run();
  db.prepare('INSERT INTO artist_fetch_scope (artist_id) VALUES (2)').run();

  const d = boot(db, clock);
  const accountsOf = (artistId) =>
    db.prepare('SELECT account_uid, first_full_done FROM account WHERE artist_id = ?').all(artistId)
      .map((a) => ({ platform: 'Y', accountUid: a.account_uid, firstFullDone: a.first_full_done }));
  const register = () => {
    const round = d.rounds.ensureStartupRound();
    for (const row of db.prepare('SELECT artist_id FROM artist_fetch_scope').all()) {
      d.scheduler.ensureTask({ roundId: round.id, artistId: row.artist_id, scope: decideFetchMode(accountsOf(row.artist_id)[0]) });
    }
    return round;
  };
  const round1 = register();
  register(); // 连续触发（619）
  const tasks = d.repository.listTasksByStatus(['queued', 'running', 'yielding']);
  assert.equal(tasks.length, 2, '两位已管理画师各一任务，重复登记不重复创建');
  assert.ok(tasks.every((task) => task.round_id === round1.id));
  const byArtist = Object.fromEntries(tasks.map((task) => [task.artist_id, task]));
  assert.equal(byArtist[1].scope, 'incremental', '617：已完成首次全量 → 日常增量');
  assert.equal(byArtist[2].scope, 'full_history', '617：新增画师首次全量获取历史');
});
