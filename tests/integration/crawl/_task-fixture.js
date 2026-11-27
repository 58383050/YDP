// M4 任务内页真库夹具族（SUP-07/12/14/15 共用同一「后台快照对比」夹具，各自独立断言）。
// 真库 + 真路由（createHandler + listenFree），不为验收新增产品面；夹具只负责播种真实行。
import http from 'node:http';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createHandler } from '../../../src/server/http.js';
import { listenFree } from '../_listen.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createSettlement } from '../../../src/server/crawl/settlement.js';
import { createCounters } from '../../../src/server/crawl/counters.js';
import { createUiPrefs } from '../../../src/server/crawl/ui-prefs.js';
import { createTaskView } from '../../../src/server/crawl/task-view.js';
import { createTaskRoutes } from '../../../src/server/crawl/task-routes.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';

export const NOW = 1700000000000;
export const HOUR = 60 * 60 * 1000;

// 副作用快照：所有抓取域持久表 + UI 偏好 + 日志，按 rowid 稳定排序（逐项相等＝无任何后台改动）。
const SNAPSHOT_TABLES = [
  'crawl_round', 'crawl_task', 'crawl_task_event', 'crawl_work', 'crawl_round_stat',
  'crawl_participation', 'rescan_queue', 'port_observation', 'ui_pref', 'log_entry',
];

export function snapshotSideEffects(db) {
  const out = {};
  for (const table of SNAPSHOT_TABLES) {
    out[table] = db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all();
  }
  return JSON.stringify(out);
}

export function createTaskFixture(t, { now = NOW } = {}) {
  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => {
    try { db.close(); } catch { /* 用例内已关闭 */ }
  });
  const repository = createCrawlRepository(db);
  const identity = createIdentityRepository(db);
  const listVersions = createVersions(db).listByWork;
  const settlement = createSettlement({ repository, listVersions });
  const counters = createCounters({ repository, settlement });
  const prefs = createUiPrefs(db);
  let current = now;
  const clock = () => current;
  const view = createTaskView({
    db, repository, counters, artistName: (id) => identity.currentName(id), clock,
  });
  const routes = createTaskRoutes({ view, prefs });

  return {
    db, repository, identity, prefs, view, routes,
    setNow(v) { current = v; },
    now: () => current,
    addArtist(id, name) {
      db.prepare("INSERT INTO artist (id, status) VALUES (?, 'confirmed')").run(id);
      db.prepare("INSERT INTO artist_name (artist_id, name, kind) VALUES (?, ?, 'current')").run(id, name);
    },
    addRound({ batchId, kind = 'incremental', startedAt = now - 1000 }) {
      return repository.createRound({ batchId, kind, startedAt });
    },
    // 直接播种真实任务行（含 created_at/updated_at）：完成时刻＝updated_at，可精确控制 24h 窗口。
    addTask({ roundId, artistId, status = 'queued', createdAt = now - 1000, completedAt = createdAt, progress = null, failCount = 0 }) {
      const info = db.prepare(
        `INSERT INTO crawl_task
           (round_id, artist_id, tier, scope, status, progress_json, fail_count, created_at, updated_at)
         VALUES (?, ?, 1, 'incremental', ?, ?, ?, ?, ?)`,
      ).run(roundId, artistId, status, progress == null ? null : JSON.stringify(progress),
        failCount, createdAt, completedAt);
      return repository.getTask(Number(info.lastInsertRowid));
    },
    addWork({ roundId, artistId, source, workId, releaseState = 'released', createdAt = now - 1000 }) {
      return repository.recordWork({ roundId, source, workId, artistId, releaseState, now: createdAt });
    },
    addEvent({ taskId, ts = now - 500, kind = 'failure', detail = { reason: 'timeout' } }) {
      return repository.appendTaskEvent({ taskId, ts, kind, detail });
    },
    startServer() {
      const server = http.createServer(createHandler({ routes, staticRoot: null }));
      return listenFree(server).then((port) => {
        t.after(() => server.close());
        return `http://127.0.0.1:${port}`;
      });
    },
  };
}
