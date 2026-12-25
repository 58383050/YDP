// B05 M1 集成：/api/waterfall* 端点（§5.1 四端点真进程 HTTP 黑盒契约）与资源管理器定位（seq 696）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { startServer } from '../../helpers/server-contract.mjs';
import { createReveal } from '../../../src/server/waterfall/reveal.js';

test('696 资源管理器定位', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Reveal696', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('wf-696', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
  db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', '55', 'available', NULL, 100)")
    .run(workId);
  db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', '55', '800x600', NULL, ?)")
    .run(workId, baseTs);
  db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)")
    .run(roundId, workId, artistId, baseTs);
  db.close();

  // 未登记本地文件：真进程如实 404，不猜路径
  const missing = await srv.request('POST', '/api/waterfall/reveal', { workId });
  assert.equal(missing.status, 404);
  assert.deepEqual(missing.body, { error: 'local_file_not_found' });

  // 非法请求体：真进程 400
  assert.equal((await srv.request('POST', '/api/waterfall/reveal', {})).status, 400);

  // 说明：Windows 下对真实进程调用 200 reveal 会弹出桌面 Explorer 窗口，
  // 因此 spawn 数组参数与无 shell 拼接断言保留直接注入桩验证。
  const spawnCalls = [];
  const reveal = createReveal({
    libraryRoot: () => '/lib-root',
    spawn: (...args) => spawnCalls.push(args),
  });
  const res = reveal.revealByRelPath('artist/55 画师.jpg');
  assert.equal(res.ok, true);
  assert.deepEqual(spawnCalls, [['explorer', ['/select,', path.resolve('/lib-root', 'artist/55 画师.jpg')], { detached: true, stdio: 'ignore' }]]);
});

test('M1 端点：GET /api/waterfall、GET /page、POST /refresh', async (t) => {
  const srv = await startServer(t);
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'RoutesM1', 'current', 'manual')").run(artistId);
  db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('wf-m1', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  for (let i = 1; i <= 45; i += 1) {
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, 'Y', ?, 'available', NULL, ?)")
      .run(workId, String(i), i * 10);
    db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '800x600', NULL, ?)")
      .run(workId, String(i), baseTs);
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)")
      .run(roundId, workId, artistId, baseTs);
  }
  db.close();

  // 首次加载建立冻结视图：载荷形状（§5.1；未知如实标，此处本地集合已知为真）
  const head = await srv.request('GET', '/api/waterfall');
  assert.equal(head.status, 200);
  assert.deepEqual(
    Object.keys(head.body).sort(),
    ['anchor', 'items', 'page', 'pageCount', 'pageCountConfirmed', 'pageCountKnown', 'pageSize', 'total', 'totalKnown', 'version', 'viewId'],
  );
  assert.equal(head.body.pageSize, 40);
  assert.equal(head.body.items.length, 40);
  assert.equal(head.body.pageCount, 2);
  assert.equal(head.body.pageCountConfirmed, true);

  // 目标逻辑页：原子载荷同时携带页码与画面；超界归真正末页（G121）
  const page = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(head.body.viewId)}&version=${head.body.version}&page=9999`,
  );
  assert.equal(page.status, 200);
  assert.equal(page.body.page, 2);
  assert.equal(page.body.items.length, 5);

  // 旧版本 seek：409 保留旧页并给原因（G122）
  const stale = await srv.request(
    'GET',
    `/api/waterfall/page?viewId=${encodeURIComponent(head.body.viewId)}&version=${head.body.version - 1}&page=1`,
  );
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error, 'stale_view');

  // 主动刷新：只读已有数据重建、原子切换（G122）；不触发抓取
  const refreshed = await srv.request('POST', '/api/waterfall/refresh', { viewId: head.body.viewId });
  assert.equal(refreshed.status, 200);
  assert.equal(refreshed.body.viewId, head.body.viewId);
  assert.equal(refreshed.body.version, head.body.version + 1);
  assert.equal(refreshed.body.items.length, 40);

  // 非法 seek 参数：400
  assert.equal((await srv.request('GET', '/api/waterfall/page?version=abc&page=1')).status, 400);
});
