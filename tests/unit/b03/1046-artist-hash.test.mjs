import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHash } from '../../../src/web/shell/routes.js';

test('1046 只消费精确的正安全整数画师目标，不猜测其他路径或账号', () => {
  assert.deepEqual(parseHash('#/artist/42'), { page: 'home', artistId: 42 });
  for (const suffix of ['', '0', '-1', '42x', '42/1', '42?uid=7', '1.5', '9007199254740992']) {
    assert.deepEqual(parseHash('#/artist/' + suffix), { page: 'home' }, suffix);
  }
});
