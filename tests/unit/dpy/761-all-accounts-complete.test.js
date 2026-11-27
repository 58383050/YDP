import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../src/server/db.js';
import { createDpyRepository } from '../../../src/server/dpy/repository.js';
import { createDpyComputation } from '../../../src/server/dpy/computation.js';

// GM-185：只有该画师同平台所有已绑定账号都成功，才算该平台标记更新完成。
function mark({ failing }) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const repository = createDpyRepository(db, { clock: () => 1000 });
  const computation = createDpyComputation({
    repository,
    identityRepo: {
      listSelection: () => [7],
      listAccounts: () => [
        { platform: 'P', accountUid: 'u1' },
        { platform: 'P', accountUid: 'u2' },
        { platform: 'P', accountUid: 'u3' },
      ],
    },
    pagesOf: () => [{ workId: 1, pageKey: null, postedAt: 100 }],
    postedAtOf: () => 200,
    accountBoundaryOf: ({ accountUid }) => ({ ok: !failing.includes(accountUid) }),
  });
  const result = computation.mark({ anchorWorkId: 1 });
  return { result, markers: repository.listMarkers([7]) };
}

test('761 全部已绑定账号成功才写 marker，且只写一行', () => {
  const { result, markers } = mark({ failing: [] });
  assert.equal(result.results[0].status, 'completed');
  assert.equal(markers.length, 1);
  assert.equal(markers[0].boundaryWorkId, 1);
});

test('761 缺一账号成功即不完成：不写 marker，状态 partial 且报出失败账号', () => {
  const { result, markers } = mark({ failing: ['u2'] });
  assert.equal(result.results[0].status, 'partial');
  assert.deepEqual(result.results[0].failedAccountUids, ['u2']);
  assert.deepEqual(markers, [], '未全成功不得写平台 marker');
});
