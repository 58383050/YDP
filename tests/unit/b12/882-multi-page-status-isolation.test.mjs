import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createDownloadRepository } from '../../../src/server/download/repository.js';
import { createWaterfallRepository } from '../../../src/server/waterfall/repository.js';
import { createLibraryRepository } from '../../../src/server/library/repository.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createPageIdentity } from '../../../src/server/waterfall/page-identity.js';
import { downloadStateOf } from '../../../src/server/library/download-state.js';
import { statusBadge } from '../../../src/web/waterfall/download-badge.js';

test('882 同 PID 不同页下载状态互不相混（作品源 ID＋页键唯一）', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-b12-882-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const repo = createDownloadRepository(db);
  const taskOf = (pageKey) => repo.createTask({
    artistId: 7,
    workId: 88001,
    pageIndex: pageKey === 'p0' ? 0 : 1,
    url: 'https://p.example/88001',
    ext: 'jpg',
    targetRelPath: `A/88001 ${pageKey} A.jpg`,
    pageKey,
    runEpoch: 1,
    now: 1700000000000,
  });
  const first = taskOf('p0');
  const second = taskOf('p1');
  assert.notEqual(first.id, second.id);
  assert.equal(repo.getTask(first.id).status, 'pending');
  assert.equal(repo.markRunning(first.id, 1700000000001), true);
  assert.equal(repo.getTask(first.id).status, 'running');
  assert.equal(repo.isMemberInFlight({ workId: 88001, pageKey: 'p0' }), true);
  assert.equal(repo.isMemberInFlight({ workId: 88001, pageKey: 'p1' }), true);
  assert.equal(repo.getTask(second.id).status, 'pending');
  assert.equal(repo.isMemberInFlight({ workId: 88001, pageKey: 'p_missing' }), false, '未提交页不能继承在途态');
  repo.complete(first.id, { fileSize: 12, now: 1700000000001 });
  assert.equal(repo.isMemberInFlight({ workId: 88001, pageKey: 'p0' }), false);
  assert.equal(repo.isMemberInFlight({ workId: 88001, pageKey: 'p1' }), true, 'p0 完成不影响 p1 在途');

  const identityRepo = createIdentityRepository(db);
  const libraryRepo = createLibraryRepository(db);
  libraryRepo.ensureConfig(path.join(dir, 'library'), path.join(dir, 'backup'));
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.setSelection(artistId, true);
  const workId = db.prepare('INSERT INTO work (created_at) VALUES (?)').run(1700000000000).lastInsertRowid;
  db.prepare(
    'INSERT INTO work_source (work_id, source, source_pid, status, origin_url, posted_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(workId, 'Y', '88001', 'available', null, 1700000000000);
  const versionIds = {};
  for (const pageKey of ['p0', 'p1']) {
    const info = db.prepare(
      'INSERT INTO work_version (work_id, source, source_pid, resolution, page_key, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(workId, 'Y', '88001', '800x600', pageKey, 1700000000000);
    versionIds[pageKey] = Number(info.lastInsertRowid);
  }
  libraryRepo.upsertFile({
    artistId,
    relPath: '88001 p0 画师.jpg',
    present: 1,
    owned: 1,
    versionId: versionIds.p0,
  });
  const waterfallRepo = createWaterfallRepository({
    db,
    released: {
      listReleased: () => [{ workId, artistId, source: 'Y' }],
      sourcesOf: () => [{ source: 'Y', sourcePid: '88001', status: 'available', originUrl: null, postedAt: 1700000000000 }],
    },
    libraryRepo,
    priority: createPriorityResolver(db),
    pageIdentity: createPageIdentity({ db }),
  });
  const cards = waterfallRepo.cardsOf(artistId);
  assert.equal(cards.length, 2);
  const byPage = (pageKey) => cards.find((card) => card.pageKey === pageKey);
  assert.equal(downloadStateOf(byPage('p0')), 'downloaded');
  assert.equal(downloadStateOf(byPage('p1')), 'not_downloaded');
  assert.deepEqual(statusBadge(byPage('p0')), { label: '✔ 已保存', kind: 'downloaded' });
  assert.equal(statusBadge(byPage('p1')), null, 'p1 的真实徽标不继承 p0 本地事实');
});
