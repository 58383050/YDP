import test from 'node:test';
import assert from 'node:assert/strict';
import { allAccountsSucceeded } from '../../../src/server/dpy/marker.js';

test('760 全账号成功门槛：单账号与缺失 ok 字段均按失败计', () => {
  assert.equal(allAccountsSucceeded([{ accountUid: 'a', ok: true }]), true);
  assert.equal(allAccountsSucceeded([{ accountUid: 'a', ok: false }]), false);
  assert.equal(allAccountsSucceeded([{ accountUid: 'a' }]), false);
});
