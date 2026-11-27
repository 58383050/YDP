import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

// GM-045：多个画师各自独立处理——一个目标无边界不得中断其余目标。
// 无早于锚点的已发布页是有效场景（751：不定位），它只意味着该目标没有标记点事实。
function fixture() {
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
  return { db, repository, computation };
}

test('753 前一目标无边界：不中断后一目标的首次执行，后者照常落 marker', () => {
  const { repository, computation } = fixture();
  const result = computation.mark({ anchorWorkId: 99 });
  assert.equal(result.results.length, 2);
  assert.deepEqual(result.results.map((row) => row.artistId), [1, 2]);
  assert.deepEqual(repository.listMarkers([1]), [], '无边界的目标不落 marker（无标记点事实）');
  assert.deepEqual(repository.listMarkers([2]).map((row) => row.boundaryWorkId), [10]);
});
