import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyArtistNames } from '../../../src/server/identity/names.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';
import { displaySourceOf } from '../../../src/server/waterfall/display-source.js';
import { startApp } from './_app-process.mjs';

const SAVED = '/api/settings/source-priorities';
const X_FIRST = { image: ['X', 'Y', 'P', 'D', 'G', 'R34'], name: ['X', 'Y', 'D', 'P', 'G', 'R34'], tag: ['Y', 'D', 'G', 'R34', 'X', 'P'] };

test('514/515 saving through the running app changes image and name results; a failed save changes nothing', async (t) => {
  const { db, request } = await startApp(t);
  const repo = createIdentityRepository(db);
  const priority = createPriorityResolver(db);
  priority.registerNewSource('X');
  db.exec("UPDATE source_adapter SET state = 'active' WHERE source = 'X'");

  const both = repo.createArtist({ status: 'confirmed' });
  applyArtistNames(repo, both, { y: 'Y-name' });
  repo.setSourceName(both, 'X', 'X-name'); // 绑定入口提交大写平台值
  const onlyY = repo.createArtist({ status: 'confirmed' });
  applyArtistNames(repo, onlyY, { y: 'Only-Y' });
  const account = repo.addAccount({ artistId: both, platform: 'Y', accountUid: 'u1', displayName: 'Y-name' });

  const workId = Number(db.prepare('INSERT INTO work (created_at) VALUES (1)').run().lastInsertRowid);
  for (const source of ['Y', 'X']) {
    db.prepare('INSERT INTO work_source (work_id, source, source_pid, status) VALUES (?, ?, ?, ?)')
      .run(workId, source, `${source}-1`, 'available');
  }
  const sources = [{ source: 'Y', status: 'available' }, { source: 'X', status: 'available' }];
  const metadata = createMetadata(db, { priority });
  const visit = (source) => metadata.applyTagsFromVisit({ workId, source, tags: [`${source}-tag`] }).applied;

  const nameOf = async (artistId) => (await request('GET', '/api/artist-panel')).body.artists
    .find((row) => row.artistId === artistId).name;
  assert.equal(visit('Y'), true);
  assert.equal(await nameOf(both), 'Y-name');
  assert.equal(displaySourceOf(sources, priority.pick), 'Y');

  db.exec(`CREATE TRIGGER reject_name BEFORE UPDATE ON source_priority
    WHEN NEW.dimension = 'name' BEGIN SELECT RAISE(ABORT, 'name write failed'); END`);
  assert.equal((await request('PUT', SAVED, X_FIRST)).status, 500);
  db.exec('DROP TRIGGER reject_name');
  assert.equal(await nameOf(both), 'Y-name');
  assert.equal(displaySourceOf(sources, priority.pick), 'Y');
  assert.equal(visit('X'), false);

  assert.equal((await request('PUT', SAVED, X_FIRST)).status, 200);
  assert.equal(await nameOf(both), 'Y-name');
  assert.equal(await nameOf(onlyY), 'Only-Y');
  assert.equal(displaySourceOf(sources, priority.pick), 'X');

  // 标签：保存本身不改已存标签（611 只存一套）；下一次访问写入按新序取舍。
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['Y-tag']);
  assert.equal(visit('X'), false);
  assert.equal(visit('Y'), true);
  assert.deepEqual(metadata.tagFactsOf(workId).tags, ['Y-tag']);

  assert.equal((await request('PATCH', `/api/accounts/${account}`, { displayName: 'Y-renamed' })).status, 200);
  assert.equal(await nameOf(both), 'Y-renamed');
});
