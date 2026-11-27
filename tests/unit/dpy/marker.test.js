import test from 'node:test';
import assert from 'node:assert/strict';

import { targetKey, boundaryOf, seenStateOf, shouldApplyComputation, allAccountsSucceeded } from '../../../src/server/dpy/marker.js';

test('751/759 目标键与决定序门槛', () => {
  assert.equal(targetKey({ artistId: 1, platform: 'P' }), '1|P');
  assert.equal(shouldApplyComputation({ applyingSeq: 3, latestSeq: 3 }), true);
  assert.equal(shouldApplyComputation({ applyingSeq: 2, latestSeq: 3 }), false);
});

test('752-02/751 边界取 postedAt<=锚点最新一页', () => {
  const boundary = boundaryOf({
    anchorPostedAt: 200,
    pages: [{ workId: 1, postedAt: 100 }, { workId: 2, postedAt: 150 }, { workId: 3, postedAt: 300 }],
  });
  assert.deepEqual(boundary, { workId: 2, postedAt: 150 });
  assert.equal(boundaryOf({ anchorPostedAt: 50, pages: [{ workId: 1, postedAt: 100 }] }), null);
});

test('751 已看判定不自动标记', () => {
  assert.equal(seenStateOf({ postedAt: 100, boundaryPostedAt: 150 }), 'seen');
  assert.equal(seenStateOf({ postedAt: 200, boundaryPostedAt: 150 }), 'not-seen');
});

test('760/761 全账号成功门槛：缺一不成功', () => {
  assert.equal(allAccountsSucceeded([{ accountUid: 'a', ok: true }, { accountUid: 'b', ok: true }]), true);
  assert.equal(allAccountsSucceeded([{ accountUid: 'a', ok: true }, { accountUid: 'b', ok: false }]), false);
  assert.equal(allAccountsSucceeded([]), false);
});
