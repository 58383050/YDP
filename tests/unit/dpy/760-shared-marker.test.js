import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

// GM-184：同一画师同平台多个账号共用一套该画师该平台的标记要求。
// 判据：边界只按（画师，平台）算，账号数量不影响边界计算次数；marker 只有一行。
function runWithAccounts(accountUids) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  let pagesCalls = 0;
  const computation = createDpyComputation({
    repository,
    identityRepo: {
      listSelection: () => [7],
      listAccounts: () => accountUids.map((accountUid) => ({ platform: 'P', accountUid })),
    },
    pagesOf: () => {
      pagesCalls += 1;
      return [{ workId: 1, pageKey: null, postedAt: 100 }];
    },
    postedAtOf: () => 200,
    accountBoundaryOf: () => ({ ok: true }),
  });
  computation.mark({ anchorWorkId: 1 });
  return { pagesCalls, markers: repository.listMarkers([7]) };
}

test('760 同画师同平台多账号共用一套标记：边界计算次数与账号数无关，marker 只一行', () => {
  const single = runWithAccounts(['u1']);
  const multi = runWithAccounts(['u1', 'u2', 'u3']);
  assert.equal(multi.pagesCalls, single.pagesCalls, '多账号不得多算一套边界');
  assert.equal(multi.markers.length, 1, '同画师同平台只有一行 marker');
  assert.equal(multi.markers[0].platform, 'P');
  assert.equal(multi.markers[0].boundaryWorkId, 1);
});
