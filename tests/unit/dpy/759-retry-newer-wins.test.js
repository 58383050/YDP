import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

// GM-123：重试是对失败集合的再计算，不是新决定——它必须继承源决定序，不能自造更大序号
// 反过来覆盖期间做出的更新决定（旧计算不得覆盖新标记）。
test('759 C1 失败→C2 新决定→重试 C1 不得覆盖 C2', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  let failFirstAccount = true;
  const identityRepo = {
    listSelection: () => [7],
    listAccounts: () => [
      { platform: 'P', accountUid: 'u1' },
      { platform: 'P', accountUid: 'u2' },
    ],
  };
  const computation = createDpyComputation({
    repository,
    identityRepo,
    pagesOf: () => [
      { workId: 1, pageKey: null, postedAt: 100 },
      { workId: 2, pageKey: null, postedAt: 150 },
    ],
    postedAtOf: () => 200,
    accountBoundaryOf: ({ accountUid }) => ({ ok: !(failFirstAccount && accountUid === 'u2') }),
  });

  const c1 = computation.mark({ anchorWorkId: 1 });
  assert.equal(c1.results[0].status, 'partial');

  failFirstAccount = false;
  const c2 = computation.mark({ anchorWorkId: 2 });
  assert.equal(c2.results[0].status, 'completed');
  const c2Marker = repository.listMarkers([7]).find((marker) => marker.platform === 'P');
  assert.equal(c2Marker.boundaryWorkId, 2);

  const retry = computation.mark({ anchorWorkId: 1, retryOf: c1.computationId });
  const retried = repository.getComputation(retry.computationId);
  assert.equal(retried.decisionSeq, c1.decisionSeq, '重试继承源决定序，不自造新决定');
  assert.equal(retry.results[0].status, 'superseded');

  const finalMarker = repository.listMarkers([7]).find((marker) => marker.platform === 'P');
  assert.equal(finalMarker.boundaryWorkId, 2, '旧计算的重试不得覆盖新决定的 marker');
});
