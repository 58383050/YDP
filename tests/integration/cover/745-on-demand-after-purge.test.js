// B06 M3 seq 745 (GM-229): 按画师手动清理普通封面缓存后不立即批量重建，只在实际展示 GET 或重新打开调度时按需生成。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { startServer } from '../../helpers/server-contract.mjs';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';

function seedLocalWorks(srv, count, png, { owned = 0, selected = true } = {}) {
  const db = srv.openDb();
  const baseTs = 1700000000000;
  const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, 'Purge745', 'current', 'manual')").run(artistId);
  if (selected) db.prepare('INSERT INTO artist_selection (artist_id) VALUES (?)').run(artistId);
  const roundId = Number(
    db.prepare("INSERT INTO crawl_round (batch_id, kind, status, started_at) VALUES ('c-745', 'incremental', 'closed', ?)")
      .run(baseTs).lastInsertRowid,
  );
  const workIds = [];
  for (let i = 1; i <= count; i += 1) {
    const relPath = `${i}.png`;
    fs.writeFileSync(path.join(srv.libraryRoot, relPath), png);
    const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (?)').run(baseTs).lastInsertRowid);
    db.prepare("INSERT INTO work_source (work_id, source, source_pid, status, posted_at) VALUES (?, 'Y', ?, 'available', ?)")
      .run(workId, String(i), baseTs + i);
    const versionId = Number(
      db.prepare("INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, 'Y', ?, '100x150', NULL, ?)")
        .run(workId, String(i), baseTs).lastInsertRowid,
    );
    db.prepare("INSERT INTO crawl_work (round_id, source, work_id, artist_id, release_state, created_at) VALUES (?, 'Y', ?, ?, 'released', ?)")
      .run(roundId, workId, artistId, baseTs);
    db.prepare('INSERT INTO local_file (artist_id, rel_path, present, owned, version_id) VALUES (?, ?, 1, ?, ?)')
      .run(artistId, relPath, owned, versionId);
    workIds.push(workId);
  }
  db.close();
  return { artistId, workIds };
}

test('745 purge-artist 清理后生成次数为 0（绝不立即批量重建），仅实际展示 GET 时按需生成', async (t) => {
  const srv = await startServer(t);
  const png = await sharp({
    create: { width: 100, height: 150, channels: 3, background: { r: 10, g: 20, b: 30 } },
  }).png().toBuffer();
  const { artistId, workIds } = seedLocalWorks(srv, 3, png, { owned: 1 });
  const [w1, w2, w3] = workIds;

  for (const w of workIds) {
    assert.equal((await srv.request('GET', `/api/cover/${w}`)).status, 200);
    assert.equal((await srv.request('GET', `/api/cover/${w}?localOnly=1`)).status, 200);
  }

  // 时刻 1：清理画师全部 3 条封面 → 清理后等待片刻，不得有任何批量重建
  assert.equal((await srv.request('POST', '/api/cover/purge-artist', { artistId })).status, 204);
  for (const w of workIds) {
    assert.equal((await srv.request('GET', `/api/cover/${w}?localOnly=1`)).status, 404);
  }
  await new Promise((r) => setTimeout(r, 60));
  for (const w of workIds) {
    assert.equal((await srv.request('GET', `/api/cover/${w}?localOnly=1`)).status, 404, '清理后不得立刻批量重建');
  }

  // 时刻 2：只展示 w2（挂载卡发起 GET /api/cover/:w2）→ 只生成 w2，w1 与 w3 仍未生成
  const hit = await srv.request('GET', `/api/cover/${w2}`);
  assert.equal(hit.status, 200);
  assert.equal(hit.headers.get('cache-control'), 'no-store');
  assert.equal((await srv.request('GET', `/api/cover/${w1}?localOnly=1`)).status, 404);
  assert.equal((await srv.request('GET', `/api/cover/${w2}?localOnly=1`)).status, 200);
  assert.equal((await srv.request('GET', `/api/cover/${w3}?localOnly=1`)).status, 404);
});

// 说明：本用例强依赖 fetchRemote 在途 Promise 栅栏与 scheduleTimer 拦截以确定性触发跨 purge 代次竞态，
// 无法由无注入黑盒进程等价触发，故保留最小内部装配以维持完整覆盖。
test('745 F03 在途请求跨越 purgeArtist：旧成功不落盘、新需求重新取图；旧失败不登记退避重建', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-745-f03-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 40, height: 20, channels: 3, background: { r: 20, g: 160, b: 80 } },
  }).png().toBuffer();

  for (const outcome of ['success', 'failure']) {
    const subDir = path.join(dir, outcome);
    let release;
    let fetches = 0;
    const timers = [];
    const events = [];
    const cache = createCoverCache({ dataDir: subDir });
    const pending = new Promise((r) => { release = r; });
    const generator = createCoverGenerator({
      cache,
      factsOf: (workId) => ({
        workId,
        artistId: 5,
        pageKey: null,
        relPath: null,
        versions: [{ source: 'Y', sourcePid: '1', status: 'ok' }],
      }),
      priority: { pick: () => 'Y' },
      clients: () => ({ fetchPosts: async () => ({ ok: true, works: [{ fileUrl: 'http://127.0.0.1/1.png' }] }) }),
      session: () => null,
      readBytes: () => { throw new Error('ENOENT'); },
      fetchRemote: () => {
        fetches += 1;
        return fetches === 1
          ? pending
          : Promise.resolve({ ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png });
      },
      scheduleTimer: (fn) => { timers.push(fn); return fn; },
      publish: (e) => events.push(e),
    });

    const stale = generator.getCover({ workId: 1 });
    await new Promise((r) => setImmediate(r));
    generator.purgeArtist(5);
    const demand = outcome === 'success' ? generator.getCover({ workId: 1 }) : null;
    release(
      outcome === 'success'
        ? { ok: true, status: 200, errorKind: null, headers: { contentType: 'image/png' }, body: png }
        : { ok: false, status: 0, errorKind: 'connection', headers: {}, body: '' },
    );
    assert.equal((await stale).ok, false, '旧代次请求在 purge 后必须作废');
    if (outcome === 'success') {
      assert.equal((await demand).ok, true, 'purge 后的新按需请求不得继承作废 Promise');
      assert.equal(fetches, 2);
      assert.equal(cache.has(1, null), true);
      assert.equal(events.length, 1);
    } else {
      assert.equal(timers.length, 0, '旧代次失败不得登记退避复活');
      assert.equal(fetches, 1);
      assert.equal(cache.has(1, null), false);
    }
  }
});

test('745 F01 清理画师封面后同一 viewId 普通滚动绝不展开未加载页全量重建', async (t) => {
  const srv = await startServer(t);
  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 30, g: 130, b: 200 } },
  }).png().toBuffer();
  // 未勾选画师单画师视图，避免后台相似轮在 GET /api/waterfall 时抢先批量生成封面。
  const { artistId, workIds } = seedLocalWorks(srv, 45, png, { owned: 0, selected: false });
  // 非快路径端点等待完整域装配完成，避免首屏轻量 fastGenerator.schedule() 固定返回 0。
  assert.equal((await srv.request('GET', '/api/artist-panel')).status, 200);
  const wf = (await srv.request('GET', `/api/waterfall?artistId=${artistId}&strict=lenient`)).body;
  const viewId = wf.viewId;

  // 初开视图：展开全部 45 件
  const first = await srv.request('POST', '/api/cover/schedule', {
    visible: [{ workId: workIds[10] }],
    imminent: [{ workId: workIds[9] }, { workId: workIds[11] }],
    rest: [],
    viewId,
  });
  assert.equal(first.status, 200);
  assert.equal(first.body.scheduled, 45);
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if ((await srv.request('GET', `/api/cover/${workIds[44]}?localOnly=1`)).status === 200) break;
    await new Promise((r) => setTimeout(r, 25));
  }
  assert.equal((await srv.request('GET', `/api/cover/${workIds[44]}?localOnly=1`)).status, 200);

  // 清理画师后在同一 viewId 内普通滚动（仅 workIds[11] 进视口）：不得重建第 2 页未加载的 45
  assert.equal((await srv.request('POST', '/api/cover/purge-artist', { artistId })).status, 204);
  const scroll = await srv.request('POST', '/api/cover/schedule', {
    visible: [{ workId: workIds[11] }],
    imminent: [{ workId: workIds[10] }, { workId: workIds[12] }],
    rest: [],
    viewId,
  });
  assert.equal(scroll.status, 200);
  assert.equal(scroll.body.scheduled, 3);
  const deadline2 = Date.now() + 10000;
  while (Date.now() < deadline2) {
    if ((await srv.request('GET', `/api/cover/${workIds[11]}?localOnly=1`)).status === 200) break;
    await new Promise((r) => setTimeout(r, 25));
  }
  assert.equal((await srv.request('GET', `/api/cover/${workIds[11]}?localOnly=1`)).status, 200);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal((await srv.request('GET', `/api/cover/${workIds[44]}?localOnly=1`)).status, 404, '普通滚动不得触发未加载第 2 页作品 45 重建');
});
