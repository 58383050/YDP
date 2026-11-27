import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

// GM-122／GM-045：重启恢复时一个无边界目标不得中断其余目标的恢复。
test('758 恢复：前一目标无边界不中断后续目标的恢复结算', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const computation = createDpyComputation({
    repository,
    identityRepo: {
      listSelection: () => [1, 2],
      listAccounts: (artistId) => [{ platform: 'P', accountUid: `u${artistId}` }],
    },
    pagesOf: ({ artistId }) => (artistId === 1 ? [] : [{ workId: 10, pageKey: null, postedAt: 100 }]),
    postedAtOf: () => 200,
    accountBoundaryOf: () => ({ ok: true }),
  });
  repository.startComputation({
    targets: [
      { artistId: 1, platform: 'P', anchorWorkId: 99, anchorPostedAt: 200, boundaryWorkId: null },
      { artistId: 2, platform: 'P', anchorWorkId: 99, anchorPostedAt: 200, boundaryWorkId: null },
    ],
  });
  computation.resume();
  assert.deepEqual(repository.listMarkers([1]), [], '无边界目标不落 marker');
  assert.deepEqual(repository.listMarkers([2]).map((row) => row.boundaryWorkId), [10], '后续目标照常结算');
});
