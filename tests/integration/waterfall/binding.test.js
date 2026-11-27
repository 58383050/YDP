// B05 M1 集成：seq 640 入口②——否认候选后独立建档默认勾选（binding.js createIndependentArtist
// 分支 → 既有写者 identity/repository.js#setSelection，不新建表/写者、不改否认判定本身）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { denyCandidate } from '../../../src/server/identity/binding.js';

test('640 否认后独立建档默认勾选', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wf-binding-'));
  const db = openDatabase(path.join(dir, 't.db'));
  migrate(db);
  test.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  const repo = createIdentityRepository(db);
  const targetA = repo.createArtist({ status: 'confirmed' });
  const targetB = repo.createArtist({ status: 'confirmed' });
  // 弱证据候选的默认否认分支（不建档）不产生勾选——既有行为不变
  const candidateId = repo.addCandidate({ artistId: targetA, platform: 'Y', accountUid: 'y-1', displayName: 'name' });
  const denied = denyCandidate(repo, candidateId, { createIndependentArtist: false });
  assert.equal(denied.artistId, null);
  // 独立建档分支：建档即默认勾选（640 义务段；与 ensureArtistFromFolder 同一义务、同一写者）
  const candidateId2 = repo.addCandidate({ artistId: targetB, platform: 'D', accountUid: 'd-1', displayName: 'n2' });
  const result = denyCandidate(repo, candidateId2, { createIndependentArtist: true });
  assert.equal(typeof result.artistId, 'number');
  assert.notEqual(result.artistId, targetB); // 新建独立画师，不复用候选所属画师
  assert.equal(repo.isSelected(result.artistId), true);
});
