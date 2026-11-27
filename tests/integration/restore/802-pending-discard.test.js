// 802：删除临时错误图，原作品不算补回成功，保留可后续处理状态；生产移除画师联动清理待确认。
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreFixture, until, NOT_IMAGE, pngCard } from './_fixture.js';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createLibraryServices } from '../../../src/server/library/routes.js';
import { createDownloadWiring } from '../../../src/server/wiring/download-domain.js';

test('802 删除临时错误图：只删待确认产物，原作品仍可后续处理，不算补回成功', async (t) => {
  const cards = [pngCard({ workId: 8502 })];
  const f = restoreFixture(t, { transfer: async () => ({ bytes: NOT_IMAGE }), cards });
  const first = await f.service.requestCard({ workId: 8502, pageKey: 'p0' });
  await until(() => f.restore.pending.list().length === 1);

  f.restore.pending.discard(f.restore.pending.list()[0].id);
  assert.deepEqual(fs.readdirSync(f.pendingDir), []);
  assert.deepEqual(f.restore.pending.list(), []);
  assert.deepEqual(f.library.repo.listFiles(1), [], '不算补回成功');
  assert.equal(f.restore.missing.items().length, 1, '原作品仍在无本地文件清单中，保留可后续处理状态');
  const again = await f.service.requestCard({ workId: 8502, pageKey: 'p0' });
  assert.equal(again.created, true, '可再次请求下载');
  assert.notEqual(again.task.id, first.task.id);
});

test('802 生产移除画师：经 library.removal 清理该画师待确认图片，不影响其他画师', async (t) => {
  const env = createWaterfallEnv(t);
  const first = env.seed.artist();
  const second = env.seed.artist();
  let download;
  const library = createLibraryServices({
    db: env.db,
    identityRepo: env.identityRepo,
    config: { libraryRoot: env.dir },
    schedule: () => {},
    download: { abortForArtist: (id) => download.abortForArtist(id) },
  });
  download = createDownloadWiring({
    db: env.db,
    dataDir: env.dir,
    library,
    identityRepo: env.identityRepo,
    waterfallOf: () => env.repository,
    clients: () => null,
    clock: env.clock,
  });
  const { pending } = download.restore;
  for (const artistId of [first, second]) {
    library.repo.upsertFolder({ artistId, relPath: `artist${artistId}` });
    pending.intake(
      { taskId: artistId, artistId, workId: artistId, pageKey: 'p0', tier: null, angle: 0, versionId: null, targetRelPath: `artist${artistId}/8601 p0 artist.png` },
      { bytes: NOT_IMAGE },
      'download_not_image',
    );
  }
  const removal = library.removal.removeArtist({ artistId: first, confirmed: true });
  assert.equal(removal.removed, true);
  assert.deepEqual(pending.list().map((r) => r.workId), [second]);
  assert.equal(fs.readdirSync(path.join(env.dir, 'restore-pending')).length, 1);
});
