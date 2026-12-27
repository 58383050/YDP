import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, B, libraryFixture, makeFolder, manualScheduler } from './_fixture.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { fileBelongsToCard } from '../../../src/server/waterfall/card-file.js';
import { parseFileWork } from '../../../src/server/library/naming.js';
import { createStartupArtistRename } from '../../../src/server/wiring/artist-rename.js';

function history(t) {
  const queue = manualScheduler();
  const f = libraryFixture(t, { schedule: queue.schedule });
  const packs = path.join(f.dir, 'packs');
  fs.mkdirSync(packs);
  f.services.pathConfig.setPackageRoot(packs);
  return { ...f, packs, queue, ...f.services };
}

function seed(f, folder, stem, bytes = A, pack = B, angle = '90') {
  makeFolder(f.libraryRoot, folder, { [stem + '.png']: bytes, [stem + '.png.rot']: angle });
  makeFolder(f.packs, folder, { [stem + '.mpkg']: pack });
}

function checkBundle(f, folder, stem, bytes = A, pack = B, angle = '90') {
  const image = path.join(f.libraryRoot, folder, stem + '.png');
  assert.deepEqual(fs.readFileSync(image), bytes);
  assert.equal(fs.readFileSync(image + '.rot', 'utf8'), angle);
  assert.deepEqual(fs.readFileSync(path.join(f.packs, folder, stem + '.mpkg')), pack);
}

function paths(root) {
  return fs.readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')).sort();
}

function assertSingle(f, artistId, folder, stem, versionId = null) {
  checkBundle(f, folder, stem);
  const base = folder + '/' + stem;
  assert.deepEqual(paths(f.libraryRoot), [base + '.png', base + '.png.rot']);
  assert.deepEqual(paths(f.packs), [base + '.mpkg']);
  const live = f.repo.listAllFiles().filter(row => row.present);
  assert.deepEqual(live.map(row => [row.artist_id, row.rel_path, row.contentKey, row.versionId]),
    [[artistId, base + '.png', contentKeyOfBytes(A), versionId]]);
}

for (const [source, old, prefix] of [
  ['Y', 'yandere', 'yande.re'], ['D', 'danbooru', 'danbooru'], ['G', 'gelbooru', 'gelbooru'],
  ['R34', 'rule34', 'rule34'], ['S', 'sakugabooru', 'sakugabooru'],
]) {
  test('593/1030/726 ' + source + ' 历史 gallery 图，目录名不变也要迁移并可重复扫描', async t => {
    const f = history(t);
    const hash = contentKeyOfBytes(A);
    seed(f, 'M/old', old + '_731_' + hash);
    f.db.exec('INSERT INTO work(id,created_at) VALUES(731,1)');
    f.db.prepare("INSERT INTO work_source(work_id,source,source_pid,status) VALUES(731,?,'731','available')").run(source);
    const versionId = createVersions(f.db).insertVersion({
      workId: 731, source, sourcePid: '731', contentKey: hash, resolution: '2000x900', now: 1,
    });
    const metadata = createMetadata(f.db);
    const tags = ['z', 'M', 'halo', 'alpha'];
    metadata.applyVisit({ workId: 731, source, tags,
      tagTypes: { M: 'artist', halo: 'general', alpha: 'copyright' }, now: 2 });
    await f.scanner.scan();
    const artistId = f.repo.findFolderByRelPath('M').artist_id;
    const stem = prefix + ' 731 M alpha z';
    for (let pass = 0; pass < 2; pass++) {
      const result = f.renamer.renameArtistFolder({ artistId, standardName: 'M', oldNames: [] });
      assert.equal(result.ok, true);
      assert.deepEqual((await f.scanner.scan()).unattributed, []);
      assertSingle(f, artistId, 'M/old', stem, versionId);
      assert.deepEqual(f.repo.artistIdsForWork({ source, id: '731' }), new Set([artistId]));
      const other = source === 'Y' ? 'D' : 'Y';
      assert.equal(f.repo.artistIdsForWork({ source: other, id: '731' }).size, 0);
      const file = { rel_path: 'M/old/' + stem + '.png', versionId: null };
      assert.equal(fileBelongsToCard(file, [{ source, sourcePid: '731' }], 0), true);
      assert.equal(fileBelongsToCard(file, [{ source: other, sourcePid: '731' }], 0), false);
      assert.deepEqual(metadata.tagFactsOf(731).tags, tags);
    }
  });
}

test('566/593 无分类历史 Y 标签全部保留，路径写入失败整批回滚后重试', async t => {
  const f = history(t);
  const old = 'yande.re 731 z Old halo stage-2';
  seed(f, 'Old/3', old);
  await f.scanner.scan();
  const artistId = f.repo.findFolderByRelPath('Old').artist_id;
  f.db.exec(`CREATE TRIGGER fail_path BEFORE UPDATE OF rel_path ON local_file
    BEGIN SELECT RAISE(ABORT, 'fixture_path_failure'); END`);
  const result = f.renamer.renameArtistFolder({ artistId, standardName: 'M', oldNames: ['Old'] });
  assert.equal(result.ok, false);
  assert.match(result.error, /fixture_path_failure/);
  assert.equal(f.repo.getFolder(artistId).rel_path, 'Old');
  assertSingle(f, artistId, 'Old/3', old);
  f.db.exec('DROP TRIGGER fail_path');
  f.queue.flush();
  const stem = 'yande.re 731 M halo stage-2 z';
  assertSingle(f, artistId, 'M/3', stem);
  assert.deepEqual((await f.scanner.scan()).unattributed, []);
  assertSingle(f, artistId, 'M/3', stem);
});

test('565/566/593 同号异内容改名碰撞，图片、旋转与包必须一一对应', async t => {
  const f = history(t);
  seed(f, 'Old', 'yande.re 731 Old alpha');
  seed(f, 'Old', 'yande.re 731 Alias alpha', B, A, '180');
  makeFolder(f.libraryRoot, 'Old', { 'notes.txt': 'Old' });
  await f.scanner.scan();
  const artistId = f.repo.findFolderByRelPath('Old').artist_id;
  const result = f.renamer.renameArtistFolder({ artistId, standardName: 'Z', oldNames: ['Old', 'Alias'] });
  assert.equal(result.ok, true);
  for (let pass = 0; pass < 2; pass++) {
    assert.deepEqual((await f.scanner.scan()).unattributed, []);
    const rows = f.repo.listFiles(artistId).filter(row => row.present);
    assert.deepEqual(rows.map(row => row.contentKey).sort(), [A, B].map(contentKeyOfBytes).sort());
    assert.equal(paths(f.libraryRoot).length, 5);
    assert.equal(paths(f.packs).length, 2);
    assert.equal(fs.readFileSync(path.join(f.libraryRoot, 'Z/notes.txt'), 'utf8'), 'Old');
    for (const row of rows) {
      const name = path.basename(row.rel_path);
      assert.deepEqual(parseFileWork(name), { source: 'Y', sourcePid: '731', pageIndex: null });
      assert.match(name, /^yande\.re 731 Z alpha(?:--dup-\d+)?\.png$/);
      const first = row.contentKey === contentKeyOfBytes(A);
      checkBundle(f, 'Z', path.parse(name).name, first ? A : B, first ? B : A, first ? '90' : '180');
    }
  }
});

test('593/1030 无分类的旧 Y 文件在原目录排序，不把词面当分类', async t => {
  const f = history(t);
  seed(f, 'M', 'yande.re 731 z M halo artist_revision');
  await f.scanner.scan();
  const artistId = f.repo.findFolderByRelPath('M').artist_id;
  const result = f.renamer.renameArtistFolder({ artistId, standardName: 'M' });
  assert.equal(result.ok, true);
  await f.scanner.scan();
  assertSingle(f, artistId, 'M', 'yande.re 731 M artist_revision halo z');
});

test('593 启动自动改名在目录名不变时仍迁移历史文件名、mpkg 与路径', async t => {
  const f = history(t);
  seed(f, 'M', 'yande.re 731 z M halo artist_revision');
  await f.scanner.scan();
  const artistId = f.repo.findFolderByRelPath('M').artist_id;
  const job = createStartupArtistRename({
    identityRepo: f.identityRepo,
    library: f.services,
    resolveNames: async ({ source }) => ({
      ok: true,
      names: [{ source, name: 'M' }],
      uid: '1',
      observation: { verdict: 'present', reason: 'user_id_match' },
    }),
    exists: async () => ({ verdict: 'present' }),
    markUnavailable: () => {},
    publish: () => {},
  });
  await job.run();
  assertSingle(f, artistId, 'M', 'yande.re 731 M artist_revision halo z');
  await job.run();
  assertSingle(f, artistId, 'M', 'yande.re 731 M artist_revision halo z');
});

test('593/726 跨站同号无版本行，重扫后仅匹配各自的目录和卡片', async t => {
  const f = history(t);
  const cases = [['Y', 'yande.re'], ['D', 'danbooru'], ['G', 'gelbooru'],
    ['R34', 'rule34'], ['S', 'sakugabooru']];
  for (const [source, prefix] of cases) {
    makeFolder(f.libraryRoot, source, { [prefix + ' 731 A ' + source + '.png']: Buffer.from(source) });
  }
  const result = await f.scanner.scan();
  assert.deepEqual(result.unattributed, []);
  for (const [source] of cases) {
    const artistId = f.repo.findFolderByRelPath(source).artist_id;
    assert.deepEqual(f.repo.artistIdsForWork({ source, id: '731' }), new Set([artistId]));
    const rows = f.repo.listFiles(artistId);
    assert.equal(rows.length, 1);
    for (const [candidate] of cases) {
      assert.equal(fileBelongsToCard(rows[0], [{ source: candidate, sourcePid: '731' }], 0),
        source === candidate);
    }
  }
});
