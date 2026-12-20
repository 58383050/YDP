import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture } from '../download/_fixture.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createCreditImport } from '../../../src/server/identity/credit-import.js';
import { archiveArtistName } from '../../../src/server/identity/names.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';

test('479 合作作品从浏览画师 A 下载到首位个人作者 B 的真实目录', async (t) => {
  let resolver = null;
  const f = downloadIntegrationFixture(t, {
    resolveCard: (card, isCurrent) => resolver(card, isCurrent),
    transfer: async () => ({ bytes: Buffer.from('479-attribution-bytes') }),
  });

  const browse = f.identityRepo.createArtist({ status: 'confirmed' });
  const firstPerson = f.identityRepo.createArtist({ status: 'confirmed' });
  f.identityRepo.setCurrentName(browse, '浏览画师A', 'manual');
  f.identityRepo.setCurrentName(firstPerson, '首位作者B', 'manual');
  f.identityRepo.setSourceName(firstPerson, 'Y', '首位作者B');
  f.identityRepo.addAccount({
    artistId: firstPerson,
    platform: 'Y',
    accountUid: '479-b',
    displayName: '首位作者B',
    evidence: [{ kind: 'catalog_tag', tag: '首位作者B' }],
  });
  f.identityRepo.createSociety({
    name: '示例/社团',
    sourceUrl: null,
    evidence: [{ kind: 'site_circle', key: 'Y:479' }],
    status: 'confirmed',
  });
  f.library.repo.upsertFolder({ artistId: browse, relPath: '浏览画师A' });
  f.library.repo.upsertFolder({ artistId: firstPerson, relPath: '首位作者B' });

  const tags = ['示例/社团', '首位作者B'];
  const tagTypes = { '示例/社团': 'circle', '首位作者B': 'artist' };
  const creditOwner = createCreditImport({
    db: f.db,
    repo: f.identityRepo,
    library: f.library,
    clientFor: () => null,
    discoverArtist: () => {},
    publish: () => {},
  }).creditOwner;

  resolver = createCardResolver({
    cardOf: () => ({
      artistId: browse,
      sources: [{ source: 'Y', sourcePid: '47901', status: 'available' }],
      tags,
      tagTypes,
      tagSource: 'Y',
    }),
    priority: createPriorityResolver(f.db),
    creditOwner,
    artistNameOf: (artistId) => archiveArtistName(f.identityRepo, artistId),
    clients: () => ({
      fetchPosts: async () => ({
        ok: true,
        works: [{
          fileUrl: 'https://files.yande.re/image/47901.jpg',
          tags: [...tags],
          width: 2000,
          height: 1000,
        }],
      }),
    }),
    versionIdOf: () => null,
  });

  const result = await f.service.requestCard({ workId: 47901, pageKey: null, tier: null });
  assert.equal(result.accepted, true);
  assert.equal(result.created, true);
  assert.equal(result.task.artist_id, firstPerson);
  assert.equal(result.task.target_rel_path.split('/')[0], '首位作者B');

  f.service.start();
  const deadline = Date.now() + 2000;
  while (f.repo.getTask(result.task.id)?.status !== 'completed' && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.equal(f.repo.getTask(result.task.id).status, 'completed');
  const local = path.join(f.libraryRoot, result.task.target_rel_path);
  assert.equal(fs.readFileSync(local, 'utf8'), '479-attribution-bytes');
  assert.equal(fs.existsSync(path.join(f.libraryRoot, '浏览画师A', path.basename(local))), false);
  assert.equal(f.repo.listTasks().length, 1, '同一作品只登记一个下载任务');
});
