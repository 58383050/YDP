import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture, makeFolder, tick } from './_fixture.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createLocalPlacement } from '../../../src/server/download/local-placement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';

const stem = 'yande.re 731 A M series';
const image = stem + '.jpg';
const old = 'M/old/' + image;
const original = Buffer.from('original');
const updated = Buffer.from('updated');

function files(root) {
  return fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile())
    .map(e => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/')).sort();
}

for (const tier of [null, 2, 3, 4, 5]) {
  test('708/907/1030 old → ' + (tier ?? '原位覆盖') + ' 保持唯一图片与配套文件', async t => {
    let requests = 0;
    let transfers = 0;
    const f = downloadIntegrationFixture(t, {
      resolveCard: card => resolver(card),
      transfer: async () => { transfers++; return { bytes: updated }; },
    });
    f.db.exec("INSERT INTO artist(id,status) VALUES(1,'confirmed'); INSERT INTO work(id,created_at) VALUES(731,1)");
    const versions = createVersions(f.db);
    const versionId = versions.insertVersion({ workId: 731, source: 'Y', sourcePid: '731',
      resolution: '2000x900', now: 1 });
    const packs = path.join(f.dir, 'packs');
    makeFolder(f.libraryRoot, 'M/old', { [image]: original, [image + '.rot']: '90' });
    makeFolder(packs, 'M/old', { [stem + '.mpkg']: 'pack' });
    f.library.pathConfig.setPackageRoot(packs);
    f.library.repo.upsertFolder({ artistId: 1, relPath: 'M' });
    f.library.repo.upsertFile({ artistId: 1, relPath: old, present: 1, owned: 1, versionId,
      contentKey: contentKeyOfBytes(original) });
    const resolver = createCardResolver({
      placeLocal: createLocalPlacement({ library: f.library, versions, repo: f.repo, publish() {} }),
      cardOf: () => ({ artistId: 1, relPath: old, sources: [{ source: 'Y', sourcePid: '731' }] }),
      artistNameOf: () => 'M', priority: { pick: () => 'Y' },
      clients: () => ({ fetchPosts: async () => {
        requests++;
        return { ok: true, works: [{ fileUrl: 'https://files.yande.re/image/731.jpg',
          galleryName: ['yandere_731_hash.jpg'], tags: ['series', 'M', 'A'] }] };
      } }),
    });
    const click = () => f.service.requestCard({ workId: 731, pageKey: null, force: true, angle: 90, tier });
    const result = await click();
    if (tier) {
      assert.equal(result.reason, 'local_complete');
      assert.equal((await click()).reason, 'local_complete');
      assert.deepEqual(f.repo.listTasks(), []);
    } else {
      assert.equal(result.created, true);
      assert.equal(result.task.target_rel_path, old);
      f.service.start();
      await tick();
      assert.equal(f.repo.getTask(result.task.id).status, 'completed');
    }
    assert.deepEqual([requests, transfers], tier ? [0, 0] : [1, 1]);
    const folder = 'M/' + (tier ?? 'old') + '/';
    const target = folder + image;
    const pack = folder + stem + '.mpkg';
    const bytes = tier ? original : updated;
    assert.deepEqual(files(f.libraryRoot), [target, target + '.rot']);
    assert.deepEqual(files(packs), [pack]);
    assert.deepEqual(fs.readFileSync(path.join(f.libraryRoot, target)), bytes);
    assert.equal(fs.readFileSync(path.join(f.libraryRoot, target + '.rot'), 'utf8'), '90');
    assert.equal(fs.readFileSync(path.join(packs, pack), 'utf8'), 'pack');
    const live = f.library.repo.listAllFiles().filter(file => file.present);
    assert.deepEqual(live.map(file => [file.artist_id, file.rel_path, file.versionId, file.contentKey]),
      [[1, target, versionId, contentKeyOfBytes(bytes)]]);
  });
}
