import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

test('753 逐画师/平台独立 target；成功者保留，失败者不回滚', () => {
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
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }, { workId: 2, pageKey: null, postedAt: 150 }],
    postedAtOf: () => 200,
    accountBoundaryOf: ({ accountUid }) => ({ ok: accountUid !== 'u2' }),
  });
  const result = computation.mark({ anchorWorkId: 2 });
  const stored = repository.getComputation(result.computationId);
  const pTarget = stored.targets.find((target) => target.platform === 'P');
  const yTarget = stored.targets.find((target) => target.platform === 'Y');
  assert.deepEqual(pTarget.accounts.filter((account) => !account.ok).map((account) => account.accountUid), ['u2']);
  assert.deepEqual(yTarget.accounts.filter((account) => !account.ok), []);
  assert.equal(stored.status, 'partial');
});
