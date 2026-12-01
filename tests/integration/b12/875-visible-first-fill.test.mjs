import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createWaterfallRoutes } from '../../../src/server/waterfall/routes.js';
import { createHandler } from '../../../src/server/http.js';
import http from 'node:http';
import { listenFree } from '../_listen.js';

const PAGE_SIZE = 40;

test('875 首屏可见区域先行填充：同一次出料先给可见窗口，异步补齐其余', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-875-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const identityRepo = createIdentityRepository(db);
  const libraryRepo = createLibraryRepository(db);
  libraryRepo.ensureConfig(path.join(dir, 'library'), path.join(dir, 'backup'));
  const crawlRepo = createCrawlRepository(db);
  const adapterRegistry = createAdapterRegistry(db);
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artistId, true);
  const round = crawlRepo.createRound({ batchId: 'b12-875', kind: 'incremental', startedAt: 1700000000000 });
  const workIds = [];
  for (let i = 1; i <= PAGE_SIZE + 1; i += 1) {
    const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(1700000000000).lastInsertRowid;
    db.prepare(
      'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(workId, 'Y', String(i), 'available', null, 1700000000000 + i);
    db.prepare(
      'INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(workId, 'Y', String(i), '800x600', null, 1700000000000);
    const row = crawlRepo.recordWork({ roundId: round.id, source: 'Y', workId, artistId, releaseState: 'candidate', now: 1700000000000 });
    crawlRepo.setWorkReleaseState(row.id, 'released');
    workIds.push(workId);
  }
  const domain = createWaterfallDomain({
    db,
    identityRepo,
    crawlRepo,
    libraryRepo,
    adapterRegistry,
    clock: () => 1700000000000,
  });
  const server = http.createServer(createHandler({
    routes: createWaterfallRoutes({ domain, reveal: null }),
    staticRoot: null,
  }));
  return listenFree(server).then((port) => {
    t.after(() => {
      server.closeAllConnections();
      server.close();
    });
    const origin = `http://127.0.0.1:${port}`;
    return fetch(`${origin}/api/waterfall`).then(async (res) => {
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.items.length, PAGE_SIZE, '首屏只填可见容量，真实卡片来自已发布库');
      assert.deepEqual(body.items.map((card) => card.workId), workIds.slice(0, PAGE_SIZE));
      assert.deepEqual(
        { page: body.page, pageCount: body.pageCount, version: body.version },
        { page: 1, pageCount: 2, version: 1 },
      );
      const nextRes = await fetch(`${origin}/api/waterfall/page?viewId=${encodeURIComponent(body.viewId)}&version=${body.version}&page=2`);
      assert.equal(nextRes.status, 200);
      const next = await nextRes.json();
      assert.deepEqual(next.items.map((card) => card.workId), workIds.slice(PAGE_SIZE));
      assert.equal(next.page, 2, '后续页在同一次快照版本上异步补齐');
    });
  });
});
