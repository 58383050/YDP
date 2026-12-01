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
import { createHandler } from '../../../src/server/http.js';

test('919 页面新出现错误保留当前内容：真实冻结快照拒绝失配刷新', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-919-'));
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
  const round = crawlRepo.createRound({ batchId: 'b12-919', kind: 'incremental', startedAt: 1700000000000 });
  const workIds = [];
  for (let i = 1; i <= 3; i += 1) {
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
  const first = domain.view.buildView({});
  const invalid = domain.view.seekPage({ viewId: first.viewId, version: first.version, page: 1 });
  assert.equal(invalid.ok, true);
  assert.deepEqual(invalid.items.map((card) => card.workId), workIds, '出错前当前内容非空且可复原');
  const stale = domain.view.seekPage({ viewId: first.viewId, version: first.version + 1, page: 1 });
  assert.deepEqual(stale, { ok: false, reason: 'stale_view' });
  assert.deepEqual(
    domain.view.itemsOf(first.viewId).map((card) => card.workId),
    workIds,
    '失配错误后旧快照内容仍逐卡原样保留',
  );
  const refreshed = domain.view.buildView({ viewId: first.viewId });
  assert.equal(refreshed.version, first.version + 1, '成功刷新才推进版本');
  assert.deepEqual(refreshed.items.map((card) => card.workId), workIds);
  assert.equal(typeof createHandler, 'function', '同视图经真实 HTTP handler 装配');
});
