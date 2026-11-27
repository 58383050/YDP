// 重扫队列执行编排与提交路由集成（seq 624/625/626/627/631/632/633/634；真实 HTTP + 真库）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createCrawlRoutes } from '../../../src/server/crawl/routes.js';
import { createRescanQueue } from '../../../src/server/crawl/queue.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createRounds } from '../../../src/server/crawl/rounds.js';
import { createScheduler } from '../../../src/server/crawl/scheduler.js';
import { createGates } from '../../../src/server/crawl/gates.js';
import { setupCrawl, createTestEngine, yRecord } from '../../unit/crawl/_crawl-fixture.js';

function tempDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b04-rescan-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

test('625 画师全量重扫提交经 rescan_queue 落账（执行前确认在 UI 半区，M4）；624 未管理画师被拒', async (t) => {
  const db = tempDb(t);
  const identity = createIdentityRepository(db);
  identity.addFetchScope(7); // 543：绑定即入抓取集合（已管理）
  let n = 1700000000000;
  const clock = () => (n += 1);
  const repository = createCrawlRepository(db);
  const queue = createRescanQueue({ repository, clock });
  const routes = createCrawlRoutes({ queue, isManaged: (artistId) => identity.getFetchScope(artistId) != null });
  const server = http.createServer(createHandler({ routes, staticRoot: os.tmpdir() }));
  const port = await listenFree(server);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${port}`;

  const ok = await fetch(`${base}/api/crawl/rescan`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ artistId: 7 }),
  });
  assert.equal(ok.status, 200);
  const payload = await ok.json();
  assert.equal(payload.queued, true);
  assert.equal(payload.merged, false);
  const row = repository.getRescan(payload.entryId);
  assert.equal(row.artist_id, 7);
  assert.equal(row.status, 'queued');

  const denied = await fetch(`${base}/api/crawl/rescan`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ artistId: 999 }),
  });
  assert.equal(denied.status, 400, '624：未管理画师（未入抓取集合）拒绝');
  assert.equal((await denied.json()).error, 'artist_not_managed');

  const bad = await fetch(`${base}/api/crawl/rescan`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ artistId: -1 }),
  });
  assert.equal(bad.status, 400);
});

test('627 负向：已确认排队无取消入口——路由枚举 0 命中，cancel 形态 404，正向排队共存', async (t) => {
  const db = tempDb(t);
  let n = 1700000000000;
  const clock = () => (n += 1);
  const repository = createCrawlRepository(db);
  const queue = createRescanQueue({ repository, clock });
  const routes = createCrawlRoutes({ queue, isManaged: () => true });
  const hits = routes.filter((r) => /cancel|remove|abort|pause/i.test(r.path));
  assert.deepEqual(hits, [], '无取消排队端点');
  const server = http.createServer(createHandler({ routes, staticRoot: os.tmpdir() }));
  const port = await listenFree(server);
  t.after(() => server.close());
  const res = await fetch(`http://127.0.0.1:${port}/api/crawl/rescan/cancel`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ entryId: 1 }),
  });
  assert.equal(res.status, 404, '取消形态不存在');
  // 正向共存：排队功能不受负向影响
  assert.equal(queue.submit(7).entry.status, 'queued');
});

// 626 用例名与实产对齐（整改 r1/B3）：「增量完成后自动执行重扫」的 kick 触发由调用方
// （组合根）负责，M1 未接组合根——本用例以显式 enqueueRescan() 模拟每次 kick，
// 断言两个语义：增量进行中不启动；被 kick 时按队列执行。
test('626 增量进行中不启动重扫；完成后由调用方 kick 才按队列执行（kick 接线 M1 未接组合根）', async (t) => {
  const crawl = setupCrawl(t);
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => (uid === 'u9' ? [yRecord(90)] : [yRecord(10)]),
  });
  // 增量轮进行中（画师 1 任务排队即视为已启动的常规增量）
  const round = crawl.rounds.ensureStartupRound();
  crawl.scheduler.ensureTask({ roundId: round.id, artistId: 1, scope: 'incremental' });
  const { entry } = crawl.queue.submit(9);
  await engine.enqueueRescan();
  assert.equal(crawl.repository.getRescan(entry.id).status, 'queued', '增量完成前重扫不启动');
  assert.equal(crawl.repository.listRescanByStatus(['running', 'done']).length, 0);
  // 常规增量完成 → 重扫按队列执行
  const task = crawl.repository.findActiveTaskByArtist(1);
  crawl.scheduler.complete(task.id);
  crawl.rounds.closeIfIdle(round.id);
  await engine.enqueueRescan();
  assert.equal(crawl.repository.getRescan(entry.id).status, 'done', '增量完成后执行');
  const rescanRounds = crawl.db.prepare("SELECT * FROM crawl_round WHERE kind = 'full-rescan'").all();
  assert.equal(rescanRounds.length, 1);
  assert.equal(crawl.db.prepare("SELECT status FROM crawl_task WHERE artist_id = 9").get().status, 'done');
});

test('631 多画师乱序提交按确认提交先后 FIFO 执行，重启继续保留队列顺序', async (t) => {
  const crawl = setupCrawl(t);
  const executed = [];
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => {
      executed.push(uid);
      return [yRecord(10)];
    },
  });
  crawl.queue.submit(3);
  crawl.queue.submit(1);
  crawl.queue.submit(2);
  await engine.enqueueRescan();
  assert.deepEqual(executed, ['u3', 'u1', 'u2'], 'FIFO＝确认提交先后');
  const entries = crawl.repository.listRescanByStatus(['done']);
  assert.equal(entries.length, 3);
});

// 632 用例名与实产对齐（整改 r1/B3）：「持续失败自动重试」的重复触发源由调用方
// （组合根）负责，M1 未接组合根——本用例以第二次显式 enqueueRescan() 模拟下一次 kick，
// 断言三个语义：失败不阻塞他画师；失败项独立回队待重试；被再次 kick 时重试成功即完成。
test('632 重扫失败独立回队、不阻塞其他画师；再次被调用方 kick 时自动重试成功（持续重试触发 M1 未接组合根）', async (t) => {
  const crawl = setupCrawl(t);
  let failU7 = true;
  const attempts = [];
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => {
      attempts.push(uid);
      if (uid === 'u7' && failU7) throw new Error('persistent_failure');
      return [yRecord(10)];
    },
  });
  crawl.queue.submit(7);
  crawl.queue.submit(8);
  await engine.enqueueRescan();
  const rows = crawl.db.prepare('SELECT * FROM rescan_queue ORDER BY id').all();
  const doneRow = rows.find((r) => r.status === 'done');
  assert.ok(doneRow, '他画师照常执行完成（不被失败阻塞）');
  assert.equal(doneRow.artist_id, 8);
  const failedRow = rows.find((r) => r.artist_id === 7);
  assert.ok(['failed_retryable', 'queued'].includes(failedRow.status), '失败项独立重试状态');
  assert.equal(attempts.filter((u) => u === 'u7').length >= 2, true, '持续失败仍自动重试（本 drain 内已重试一次）');
  // 后续触发继续独立重试（持续失败时独立自动重试）
  failU7 = false;
  await engine.enqueueRescan();
  assert.equal(crawl.db.prepare("SELECT status FROM rescan_queue WHERE artist_id = 7").get().status, 'done', '重试成功后完成');
});

test('633/634 自动恢复账号补扫与人工全量重扫共用 FIFO：同画师范围交集自动合并、保留最早位、不漏范围', async (t) => {
  const crawl = setupCrawl(t);
  const executed = [];
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (platform, uid) => {
      executed.push(uid);
      return [yRecord(10), yRecord(11)];
    },
  });
  const auto = crawl.queue.submit(5).entry; // 自动恢复账号补扫入口（B02 接缝注入同一队列）
  const manual = crawl.queue.submit(5); // 人工全量重扫：同画师 → 自动合并
  assert.equal(manual.merged, true);
  assert.equal(manual.entry.id, auto.id, '保留最早排队位');
  await engine.enqueueRescan();
  assert.deepEqual(executed, ['u5'], '合并后只执行一次');
  const rows = crawl.db.prepare('SELECT * FROM rescan_queue').all();
  assert.equal(rows.length, 1, '无第二套队列、无重复执行');
  const task = crawl.db.prepare("SELECT scope, status FROM crawl_task WHERE artist_id = 5").get();
  assert.equal(task.scope, 'full_history', '合并后不漏处理任务范围（全量范围不变）');
  assert.equal(task.status, 'done');
});

// 二审 r3 B01 / 整改 r4：失败隔离正式用例（真库 + 真 fetch 失败，不用 throw 冒充）。
// 两画师排队，第一位「相似度取数」pairs.similarity 走真 fetch 到销毁 socket 的本地端口而失败。
// 断言：调用方正常返回、visited 两位都到、failure 事件 2 条且按真实阶段分类（crawl）、
// rescan_queue 无 running 残留、两位终态正确。改前异常冒出 enqueueRescan（visited 只 u1、
// events=[]、entry 卡 running），改后通过。
test('632 失败隔离：相似度取数真 fetch 失败不中断重扫队列（双到／2 条 crawl 失败事件／无 running／双终态正确）', async (t) => {
  const crawl = setupCrawl(t);
  // 真 fetch 失败：accept 即销毁 socket → fetch 抛 TypeError: fetch failed（cause ECONNRESET）
  const dead = http.createServer();
  dead.on('connection', (socket) => socket.destroy());
  await new Promise((resolve) => dead.listen(0, '127.0.0.1', resolve));
  const deadPort = dead.address().port;
  t.after(() => dead.close());

  const visited = [];
  const engine = createTestEngine(crawl, {
    accountsOf: (artistId) => [{ platform: 'Y', accountUid: `u${artistId}`, firstFullDone: 1 }],
    fetchRecords: async (_platform, uid) => {
      visited.push(uid);
      // 画师 1 → sourcePid '101'（相似度取数走真 fetch 必失败）；画师 2 → '202'（成功回执）
      return [yRecord(uid === 'u1' ? 101 : 202)];
    },
    pairs: {
      findRecord: () => null,
      cover: async () => ({ ok: true }),
      similarity: async (ref) => {
        if (String(ref.sourcePid) === '101') {
          await fetch(`http://127.0.0.1:${deadPort}/similarity`); // 真网络取数 → 抛错
        }
        return { ok: true };
      },
    },
  });
  crawl.queue.submit(1);
  crawl.queue.submit(2);

  // 任何异常都不得逃出 enqueueRescan；调用方能正常返回
  let result = 'fulfilled';
  try {
    await engine.enqueueRescan();
  } catch (err) {
    result = String(err);
  }

  const queue = crawl.db.prepare('SELECT artist_id, status FROM rescan_queue ORDER BY id').all();
  const running = crawl.db.prepare("SELECT COUNT(*) AS n FROM rescan_queue WHERE status = 'running'").get().n;
  const tasks = crawl.db.prepare('SELECT artist_id, status, fail_count FROM crawl_task ORDER BY id').all();
  const events = crawl.db
    .prepare("SELECT detail_json FROM crawl_task_event WHERE kind = 'failure' ORDER BY id")
    .all()
    .map((r) => JSON.parse(r.detail_json).type ?? null);
  t.diagnostic(`STATE ${JSON.stringify({ result, visited, queue, running, events, tasks })}`);

  assert.equal(result, 'fulfilled', '任何异常都不逃出 enqueueRescan，调用方正常返回');
  assert.deepEqual(visited, ['u1', 'u2', 'u1'], '两位画师都到，失败不中断队列且失败项独立重试');
  assert.deepEqual(events, ['crawl', 'crawl'], '两次失败各经唯一写者落 1 条 failure 事件且按真实阶段分类');
  assert.equal(running, 0, 'rescan_queue 无 running 残留');
  const a1 = queue.find((r) => r.artist_id === 1);
  const a2 = queue.find((r) => r.artist_id === 2);
  assert.equal(a1.status, 'queued', '画师 1 失败可重试回队（非 done、非 running）');
  assert.equal(a2.status, 'done', '画师 2 照常完成');
  for (const task of tasks.filter((x) => x.artist_id === 1)) {
    assert.equal(task.status, 'failed_retryable', '失败任务置 failed_retryable');
    assert.equal(task.fail_count, 1, '失败计数 +1（615）');
  }
  assert.equal(tasks.find((x) => x.artist_id === 2).status, 'done', '画师 2 任务 done');
});
