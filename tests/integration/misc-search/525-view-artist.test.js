import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { createMiscSearchDomain } from '../../../src/server/wiring/misc-search.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// 525：真实 identity 域读面（listAccountsByPlatformUid / listConflictRows / currentName）
// 回答「查看画师」三态。这里不复制身份判定，只断言复用点与三态输出。
function setup(t) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const identityRepo = createIdentityRepository(db);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-misc-525-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const name of ['a.png', 'b.png', 'c.png']) fs.writeFileSync(path.join(dir, name), Buffer.from(name));
  const domain = createMiscSearchDomain({
    db,
    identityRepo,
    fsOps: fs,
    clock: () => 1000,
    sources: [
      { id: 'yande', async query(image) {
        if (image.relPath === 'a.png') {
          return { sourceId: 'yande', status: 'ok', candidates: [
            { kind: 'original', originalUrl: 'https://yande.re/post/show/1', artist: { id: 'stable-1', name: '同名人' } },
          ] };
        }
        if (image.relPath === 'b.png') {
          return { sourceId: 'yande', status: 'ok', candidates: [
            { kind: 'original', originalUrl: 'https://yande.re/post/show/2', artist: { id: 'stable-2', name: '同名人' } },
          ] };
        }
        return { sourceId: 'yande', status: 'ok', candidates: [] };
      } },
      { id: 'iqdb', async query() { return { sourceId: 'iqdb', status: 'ok', candidates: [] }; } },
      { id: 'saucenao', async query() { return { sourceId: 'saucenao', status: 'ok', candidates: [] }; } },
    ],
  });
  return { db, identityRepo, domain, dir };
}

test('525 集成：同名不同稳定 ID 各自判定，重名不合并', async (t) => {
  const { identityRepo, domain, dir } = setup(t);
  const artistId = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.addName({ artistId, name: '同名人', kind: 'current' });
  identityRepo.addAccount({ artistId, platform: 'Y', accountUid: 'stable-1' });

  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  const read = domain.read({ batchId });

  assert.equal(read.counts.verified, 2);
  assert.equal(read.groups.length, 2);
  const byId = new Map(read.groups.map((group) => [group.artist.id, group]));
  assert.deepEqual(byId.get('stable-1').viewArtist, {
    state: 'registered',
    artistId,
    name: '同名人',
    platform: 'Y',
    accountUid: 'stable-1',
  });
  assert.equal(byId.get('stable-2').viewArtist.state, 'unregistered');
  assert.equal(byId.get('stable-2').viewArtist.artistId, undefined);
  assert.deepEqual(read.unknown.map((image) => image.relPath), ['not found/c.png']);
});

test('525 集成：同一稳定身份被绑到两个画师 → disputed，不指认任何一个', async (t) => {
  const { identityRepo, domain, dir } = setup(t);
  const first = identityRepo.createArtist({ status: 'confirmed' });
  const second = identityRepo.createArtist({ status: 'confirmed' });
  identityRepo.addName({ artistId: first, name: '甲', kind: 'current' });
  identityRepo.addName({ artistId: second, name: '乙', kind: 'current' });
  identityRepo.addAccount({ artistId: first, platform: 'Y', accountUid: 'stable-1' });
  identityRepo.addAccount({ artistId: second, platform: 'Y', accountUid: 'stable-1' });

  const { batchId } = domain.createBatch({ root: dir });
  await domain.advance({ batchId, limit: 10 });
  const [group] = domain.read({ batchId }).groups;

  assert.equal(group.artist.id, 'stable-1');
  assert.equal(group.viewArtist.state, 'disputed');
  assert.equal(group.viewArtist.artistId, undefined);
  assert.deepEqual([...group.viewArtist.candidates].sort((a, b) => a - b), [first, second].sort((a, b) => a - b));
});
