import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

function setup() {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const identityRepo = {
    listSelection: () => [7],
    listAccounts: (artistId) => [
      { platform: 'P', accountUid: 'u1' },
      { platform: 'P', accountUid: 'u2' },
      { platform: 'Y', accountUid: 'y1' },
    ],
  };
  const pagesOf = ({ artistId, source }) => [{ workId: 1, pageKey: null, postedAt: 100 }, { workId: 2, pageKey: null, postedAt: 150 }];
  const postedAtOf = (workId) => 200;
  const outcomes = new Map([['u1', true], ['u2', false], ['y1', true]]);
  const accountBoundaryOf = ({ accountUid }) => ({ ok: outcomes.get(accountUid) });
  const computation = createDpyComputation({ repository, identityRepo, pagesOf, postedAtOf, accountBoundaryOf });
  return { repository, computation };
}

test('753/760 逐画师/平台独立 target；成功者保留，失败者不回滚', () => {
  const { repository, computation } = setup();
  const result = computation.mark({ anchorWorkId: 2 });
  const byKey = new Map(result.results.map((row) => [`${row.artistId}|${row.platform}`, row]));
  assert.equal(byKey.get('7|P').status, 'partial');
  assert.deepEqual(byKey.get('7|P').failedAccountUids, ['u2']);
  assert.equal(byKey.get('7|Y').status, 'completed');
  assert.ok(repository.listMarkers([7]).some((marker) => marker.platform === 'Y' && marker.boundaryWorkId != null));
  assert.ok(!repository.listMarkers([7]).some((marker) => marker.platform === 'P'));
});

test('752-02/761 账号全集缺一成功即不判平台完成', () => {
  const { repository, computation } = setup();
  computation.mark({ anchorWorkId: 2 });
  assert.ok(!repository.listMarkers([7]).some((marker) => marker.platform === 'P'));
});

test('759 未结束的新请求仲裁：旧决定不覆盖新决定', () => {
  const { repository, computation } = setup();
  const first = computation.mark({ anchorWorkId: 2 });
  const targets = [{ artistId: 7, platform: 'Y', anchorWorkId: 2, anchorPostedAt: 200, boundaryWorkId: 2 }];
  const second = repository.startComputation({ targets });
  assert.equal(repository.arbitrate({ artistId: 7, platform: 'Y', candidateSeq: first.decisionSeq }), 'superseded');
  assert.equal(repository.arbitrate({ artistId: 7, platform: 'Y', candidateSeq: second.decisionSeq }), 'apply');
});

test('758 恢复：running target 经 resume 仲裁', () => {
  const { repository, computation } = setup();
  const first = computation.mark({ anchorWorkId: 2 });
  const targets = [{ artistId: 7, platform: 'P', anchorWorkId: 2, anchorPostedAt: 200, boundaryWorkId: 2 }];
  const later = repository.startComputation({ targets });
  computation.resume();
  const after = repository.getComputation(first.computationId);
  assert.ok(after.targets.every((target) => target.status !== 'running' || repository.arbitrate({ artistId: target.artistId, platform: target.platform, candidateSeq: after.decisionSeq }) === 'apply'));
});
