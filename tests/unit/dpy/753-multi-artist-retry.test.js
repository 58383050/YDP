// B05 M5（R2-B10）：逐账号提供方按画师/平台隔离；部分失败可重试；成功者保留。
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

test('753 两画师互不干扰：一画师失败不回滚另一画师，重试只补失败目标', () => {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const accounts = new Map([
    [7, [{ platform: 'P', accountUid: 'u1' }, { platform: 'P', accountUid: 'u2' }, { platform: 'Y', accountUid: 'y1' }]],
    [8, [{ platform: 'P', accountUid: 'p1' }, { platform: 'Y', accountUid: 'y2' }]],
  ]);
  let failing = new Set(['7|P|u2', '8|Y|y2']);
  const computation = createDpyComputation({
    repository,
    identityRepo: {
      listSelection: () => [7, 8],
      listAccounts: (artistId) => accounts.get(artistId) ?? [],
    },
    pagesOf: ({ artistId, source }) => [{ workId: 100 + artistId, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 200,
    accountBoundaryOf: ({ artistId, platform, accountUid }) => ({
      ok: !failing.has(`${artistId}|${platform}|${accountUid}`),
    }),
  });

  const first = computation.mark({ anchorWorkId: 1 });
  const markersOf = (artistId) => repository.listMarkers([artistId])
    .map((marker) => [marker.platform, marker.boundaryWorkId].join(':'));
  assert.deepEqual(markersOf(7).sort(), ['Y:107'], '画师 7 的 P 失败不得影响 Y 成功');
  assert.deepEqual(markersOf(8).sort(), ['P:108'], '画师 8 的 Y 失败不得影响 P 成功');
  assert.equal(repository.getComputation(first.computationId).status, 'partial');

  failing = new Set();
  const retry = computation.mark({ anchorWorkId: 1, retryOf: first.computationId });
  const retried = repository.getComputation(retry.computationId);
  assert.deepEqual(
    retried.targets.map((target) => `${target.artistId}|${target.platform}`).sort(),
    ['7|P', '8|Y'],
    '重试只覆盖失败目标',
  );
  assert.deepEqual(markersOf(7).sort(), ['P:107', 'Y:107'], '成功者保留且失败者补回');
  assert.deepEqual(markersOf(8).sort(), ['P:108', 'Y:108'], '成功者保留且失败者补回');
});
