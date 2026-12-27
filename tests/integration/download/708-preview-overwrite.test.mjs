import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { downloadIntegrationFixture, tick } from './_fixture.js';
import { createLocalPlacement } from '../../../src/server/download/local-placement.js';
import { createVersions } from '../../../src/server/platform/works/versions.js';
import { rotationSidecarOf } from '../../../src/server/library/naming.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';

for (const tier of [null, 5]) test('708/907 只处理服务端当前页，忽略客户端路径 ' + (tier ?? '直接下载'), async t => {
  const relPath = tier ? '画师甲/2/907_p0.jpg' : '画师甲/907_p0.jpg';
  const f = downloadIntegrationFixture(t, { resolveCard: (...args) => resolver(...args) });
  f.db.exec("INSERT INTO artist(id,status) VALUES(1,'confirmed'); INSERT INTO work(id,created_at) VALUES(907,1)");
  const versions = createVersions(f.db);
  const versionId = versions.insertVersion({
    workId: 907, source: 'P', sourcePid: '907', resolution: '2000x1000', pageKey: 'p0', now: 2,
  });
  const resolver = createCardResolver({
    placeLocal: createLocalPlacement({ library: f.library, versions, repo: f.repo, publish() {} }),
    cardOf: () => ({ artistId: 1, relPath, sources: [{ source: 'P', sourcePid: '907' }] }),
    priority: { pick: () => 'P' },
    session: () => ({ cookies: 'fixture' }),
    artistNameOf: () => '画师甲',
    clients: () => ({ fetchIllustPages: async () => ({
      ok: true, pages: [{ originUrl: 'https://i.pximg.net/img-original/907_p0.jpg' }],
    }) }),
  });
  f.library.repo.upsertFolder({ artistId: 1, relPath: '画师甲' });
  const destination = '画师甲/5/907_p0.jpg';
  const file = path.join(f.libraryRoot, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'old');
  const other = tier ? '画师甲/2/907_p1.jpg' : '画师甲/907_p1.jpg';
  fs.writeFileSync(path.join(f.libraryRoot, other), 'untouched');
  f.library.repo.upsertFile({ artistId: 1, relPath, present: 1, owned: 1, versionId });
  const req = { workId: 907, pageKey: 'p0', tier, force: true, relPath: other };
  if (tier) {
    const packages = path.join(f.dir, 'packages');
    const companion = path.join(packages, '画师甲/2/907_p0.mpkg');
    fs.mkdirSync(path.dirname(companion), { recursive: true });
    f.library.pathConfig.setPackageRoot(packages);
    fs.writeFileSync(companion, 'archive');
    fs.writeFileSync(rotationSidecarOf(file), '90');
    const target = path.join(f.libraryRoot, destination);
    for (let click = 0; click < 2; click++) {
      assert.equal((await f.service.requestCard(req)).reason, 'local_complete');
      assert.equal(fs.existsSync(file), false);
      assert.equal(fs.existsSync(companion), false);
      assert.equal(fs.readFileSync(path.join(packages, '画师甲/5/907_p0.mpkg'), 'utf8'), 'archive');
      assert.equal(fs.existsSync(rotationSidecarOf(file)), false);
      assert.equal(fs.readFileSync(rotationSidecarOf(target), 'utf8'), '90');
      assert.equal(fs.readFileSync(target, 'utf8'), 'old');
      assert.equal(fs.readFileSync(path.join(f.libraryRoot, other), 'utf8'), 'untouched');
      assert.deepEqual(f.library.repo.listFiles(1).map(row => [row.rel_path, row.versionId]), [[destination, versionId]]);
      assert.deepEqual(f.repo.listTasks(), []);
    }
    return;
  }
  const { task } = await f.service.requestCard(req);
  assert.equal(task.target_rel_path, relPath);
  assert.equal(task.tier, null);
  assert.equal((await f.service.requestCard(req)).reason, 'task_exists');
  assert.equal(fs.readFileSync(file, 'utf8'), 'old');
  f.service.start();
  await tick();
  assert.equal(f.repo.getTask(task.id).status, 'completed');
  assert.deepEqual(fs.readFileSync(file), Buffer.from([1, 2, 3]));
  assert.equal(fs.readFileSync(path.join(f.libraryRoot, other), 'utf8'), 'untouched');
  assert.deepEqual(fs.readdirSync(path.dirname(file)).sort(), ['907_p0.jpg', '907_p1.jpg']);
  assert.equal(f.library.repo.listFiles(1).length, 1);
});
