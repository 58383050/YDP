// B06 M3 seq 745 (GM-229): 按画师手动清理普通封面缓存后不立即批量重建，只在实际展示 GET 或重新打开调度时按需生成。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createCoverGenerator } from '../../../src/server/cover/generator.js';
import { createCoverRoutes } from '../../../src/server/cover/routes.js';

test('745 purge-artist 清理后生成次数为 0（绝不立即批量重建），仅实际展示 GET 时按需生成', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-745-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 100, height: 150, channels: 3, background: { r: 10, g: 20, b: 30 } },
  }).png().toBuffer();

  let generated = [];
  const cache = createCoverCache({ dataDir: dir });
  for (const workId of [1, 2, 3]) {
    cache.write({ workId, pageKey: null, artistId: 5, contentType: 'image/png', bytes: png });
  }

  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({
      workId,
      artistId: 5,
      pageKey: null,
      relPath: `${workId}.png`,
      versions: [{ source: 'Y', sourcePid: String(workId), page_key: null, content_key: null, status: 'ok' }],
    }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: (relPath) => {
      generated.push(relPath);
      return png;
    },
  });

  const routes = createCoverRoutes({ generator, viewItemsOf: () => [] });
  const purge = routes.find((r) => r.method === 'POST' && r.path === '/api/cover/purge-artist');
  const getCover = routes.find((r) => r.method === 'GET' && r.path === '/api/cover/:workId');

  // 时刻 1：清理画师 5 全部 3 条封面 → 清理后等待片刻，不得有任何批量重建
  let purgeStatus = 0;
  purge.handler({ body: { artistId: 5 }, res: { writeHead(n) { purgeStatus = n; }, end() {} } });
  assert.equal(purgeStatus, 204);
  assert.equal(cache.has(1, null), false);
  assert.equal(cache.has(2, null), false);
  assert.equal(cache.has(3, null), false);
  await new Promise((r) => setTimeout(r, 40));
  assert.deepEqual(generated, [], '清理后不得立刻批量重建');

  // 时刻 2：只展示 workId=2（挂载卡发起 GET /api/cover/2）→ 只生成 workId=2，1 与 3 仍未生成
  const written = { head: null, body: null };
  await getCover.handler({
    params: { workId: '2' },
    query: new URLSearchParams(),
    res: {
      writeHead: (status, headers) => { written.head = { status, headers }; },
      end: (buf) => { written.body = buf; },
    },
  });
  assert.equal(written.head.status, 200);
  assert.equal(written.head.headers['Cache-Control'], 'no-store');
  assert.deepEqual(generated, ['2.png'], '仅实际展示的 2 被按需生成');
  assert.equal(cache.has(1, null), false);
  assert.equal(cache.has(2, null), true);
  assert.equal(cache.has(3, null), false);
});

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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-745-scroll-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const png = await sharp({
    create: { width: 20, height: 20, channels: 3, background: { r: 30, g: 130, b: 200 } },
  }).png().toBuffer();

  const items = Array.from({ length: 45 }, (_, i) => ({ workId: i + 1, artistId: 5, pageKey: null }));
  const cache = createCoverCache({ dataDir: dir });
  const generator = createCoverGenerator({
    cache,
    factsOf: (workId) => ({ workId, artistId: 5, pageKey: null, relPath: `${workId}.png`, versions: [{ source: 'Y', sourcePid: String(workId), status: 'ok' }] }),
    priority: { pick: () => 'Y' },
    clients: () => ({}),
    session: () => null,
    readBytes: () => png,
    concurrency: 4,
  });

  const routes = createCoverRoutes({ generator, viewItemsOf: () => items });
  const schedule = routes.find((r) => r.method === 'POST' && r.path === '/api/cover/schedule');

  // 初开视图 wf-1：展开全部 45 件
  assert.equal(schedule.handler({ body: { visible: [{ workId: 11 }], imminent: [{ workId: 10 }, { workId: 12 }], rest: [], viewId: 'wf-1' } }).scheduled, 45);
  await new Promise((resolve) => {
    const check = () => (cache.has(45, null) ? resolve() : setTimeout(check, 10));
    check();
  });

  // 清理画师 5 后在同一 wf-1 内普通滚动（仅 12 进视口）：不得重建第 2 页未加载的 45
  generator.purgeArtist(5);
  const res = schedule.handler({ body: { visible: [{ workId: 12 }], imminent: [{ workId: 11 }, { workId: 13 }], rest: [], viewId: 'wf-1' } });
  assert.equal(res.scheduled, 3);
  await new Promise((resolve) => {
    const check = () => (cache.has(12, null) ? resolve() : setTimeout(check, 10));
    check();
  });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(cache.has(45, null), false, '普通滚动不得触发未加载第 2 页作品 45 重建');
});
