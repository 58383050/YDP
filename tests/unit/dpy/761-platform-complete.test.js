import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

test('761 账号全集缺一成功即不判平台完成', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const identityRepo = {
    listSelection: () => [7],
    listAccounts: () => [
      { platform: 'P', accountUid: 'u1' },
      { platform: 'P', accountUid: 'u2' },
      { platform: 'Y', accountUid: 'y1' },
    ],
  };
  const computation = createDpyComputation({
    repository,
    identityRepo,
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 200,
    accountBoundaryOf: ({ accountUid }) => ({ ok: accountUid !== 'u2' }),
  });
  computation.mark({ anchorWorkId: 1 });
  const platforms = repository.listMarkers([7]).map((marker) => marker.platform);
  assert.equal(platforms.includes('P'), false);
  assert.equal(platforms.includes('Y'), true);
});
